"""Administrative control endpoints: severity override, duplicate merge, categories, CSV export, audit logs."""

import csv
from io import StringIO
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.dependencies import require_roles
from app.database.session import get_db
from app.models.complaint import Complaint, ComplaintCategory, ComplaintStatusHistory
from app.models.enums import DuplicateStatus, PriorityLevel, UserRoleName
from app.models.intelligence import AuditLog, DuplicateCandidate
from app.models.user import User
from app.schemas.complaint import (
    AuditLogOut,
    CategoryCreate,
    CategoryOut,
    SeverityOverrideRequest,
)
from app.services.audit import record_audit_log
from app.workers.digest import find_sla_overdue_complaints

router = APIRouter(prefix="/admin", tags=["Admin"])


@router.patch("/complaints/{complaint_id}/severity")
def override_complaint_severity(
    complaint_id: uuid.UUID,
    payload: SeverityOverrideRequest,
    admin: User = Depends(require_roles(UserRoleName.ADMIN)),
    db: Session = Depends(get_db),
) -> dict:
    """Override a complaint's AI-computed severity score and priority tier."""
    comp = db.get(Complaint, complaint_id)
    if not comp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Complaint not found.")
    if payload.priority not in {p.value for p in PriorityLevel}:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid priority value.")

    old_priority = comp.priority
    old_score = comp.severity_score
    comp.priority = payload.priority
    comp.severity_score = payload.severity_score
    comp.is_priority_overridden = True

    record_audit_log(
        db,
        actor_id=admin.id,
        action="admin.severity_overridden",
        resource_type="complaint",
        resource_id=str(comp.id),
        details={
            "old_priority": old_priority,
            "new_priority": payload.priority,
            "old_score": old_score,
            "new_score": payload.severity_score,
            "note": payload.note,
        },
    )
    db.commit()
    return {"id": str(comp.id), "priority": comp.priority, "severity_score": comp.severity_score}


@router.get("/duplicates")
def list_duplicate_candidates(
    _admin: User = Depends(require_roles(UserRoleName.ADMIN)),
    db: Session = Depends(get_db),
) -> list[dict]:
    """List pending duplicate complaint pairs for admin review."""
    rows = db.scalars(
        select(DuplicateCandidate)
        .where(DuplicateCandidate.status == DuplicateStatus.PENDING_REVIEW.value)
        .order_by(DuplicateCandidate.similarity_score.desc())
    ).all()
    results = []
    for row in rows:
        src = db.get(Complaint, row.source_complaint_id)
        cand = db.get(Complaint, row.candidate_complaint_id)
        if src and cand:
            results.append(
                {
                    "id": str(row.id),
                    "similarity_score": row.similarity_score,
                    "distance_meters": row.distance_meters,
                    "text_similarity": row.text_similarity,
                    "source": {"id": str(src.id), "tracking_code": src.tracking_code, "title": src.title},
                    "candidate": {"id": str(cand.id), "tracking_code": cand.tracking_code, "title": cand.title},
                }
            )
    return results


@router.post("/duplicates/{duplicate_id}/merge")
def merge_duplicate_complaint(
    duplicate_id: uuid.UUID,
    admin: User = Depends(require_roles(UserRoleName.ADMIN)),
    db: Session = Depends(get_db),
) -> dict:
    """Confirm and merge a duplicate complaint into its canonical parent complaint."""
    dup = db.get(DuplicateCandidate, duplicate_id)
    if not dup:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Duplicate candidate not found.")

    src = db.get(Complaint, dup.source_complaint_id)
    cand = db.get(Complaint, dup.candidate_complaint_id)
    if not src or not cand:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Referenced complaint missing.")

    src.merged_into_id = cand.id
    dup.status = DuplicateStatus.CONFIRMED_DUPLICATE.value
    dup.reviewed_by_id = admin.id
    dup.review_note = f"Merged {src.tracking_code} into {cand.tracking_code}"

    db.add(
        ComplaintStatusHistory(
            complaint_id=src.id,
            changed_by_id=admin.id,
            from_status=src.status,
            to_status=src.status,
            note=f"Marked as duplicate of {cand.tracking_code}.",
            is_internal=True,
        )
    )

    record_audit_log(
        db,
        actor_id=admin.id,
        action="admin.duplicate_merged",
        resource_type="complaint",
        resource_id=str(src.id),
        details={"merged_into": str(cand.id), "duplicate_record_id": str(dup.id)},
    )
    db.commit()
    return {"status": "merged", "source_id": str(src.id), "target_id": str(cand.id)}


@router.post("/categories", response_model=CategoryOut, status_code=status.HTTP_201_CREATED)
def create_category(
    payload: CategoryCreate,
    admin: User = Depends(require_roles(UserRoleName.ADMIN)),
    db: Session = Depends(get_db),
) -> CategoryOut:
    """Create a new civic complaint category (Admin only)."""
    existing = db.scalar(select(ComplaintCategory).where(ComplaintCategory.slug == payload.slug))
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Category slug already exists.")

    cat = ComplaintCategory(**payload.model_dump())
    db.add(cat)
    db.flush()
    record_audit_log(
        db,
        actor_id=admin.id,
        action="admin.category_created",
        resource_type="complaint_category",
        resource_id=str(cat.id),
        details={"slug": cat.slug, "name": cat.name},
    )
    db.commit()
    db.refresh(cat)
    return CategoryOut.model_validate(cat)


@router.get("/export/csv")
def export_complaints_csv(
    admin: User = Depends(require_roles(UserRoleName.ADMIN)),
    db: Session = Depends(get_db),
) -> Response:
    """Export all complaints as a downloadable CSV report."""
    complaints = db.scalars(select(Complaint).order_by(Complaint.created_at.desc())).all()
    buf = StringIO()
    writer = csv.writer(buf)
    writer.writerow(
        [
            "Tracking Code",
            "Title",
            "Category",
            "Status",
            "Priority",
            "Severity Score",
            "Zone",
            "Latitude",
            "Longitude",
            "Created At",
            "Resolved At",
        ]
    )
    for c in complaints:
        writer.writerow(
            [
                c.tracking_code,
                c.title,
                c.category.name if c.category else "",
                c.status,
                c.priority,
                c.severity_score,
                c.ward_or_zone or "",
                c.latitude,
                c.longitude,
                c.created_at.isoformat() if c.created_at else "",
                c.resolved_at.isoformat() if c.resolved_at else "",
            ]
        )

    record_audit_log(
        db,
        actor_id=admin.id,
        action="admin.csv_exported",
        resource_type="complaint",
        details={"row_count": len(complaints)},
    )
    db.commit()

    return Response(
        content=buf.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=civiceye_complaints_export.csv"},
    )


@router.get("/audit-logs", response_model=list[AuditLogOut])
def list_audit_logs(
    limit: int = Query(default=50, ge=1, le=200),
    _admin: User = Depends(require_roles(UserRoleName.ADMIN)),
    db: Session = Depends(get_db),
) -> list[AuditLogOut]:
    """Retrieve recent immutable audit log entries."""
    logs = db.scalars(select(AuditLog).order_by(AuditLog.created_at.desc()).limit(limit)).all()
    return [AuditLogOut.model_validate(log) for log in logs]


@router.get("/sla-overdue")
def list_sla_overdue(
    _admin: User = Depends(require_roles(UserRoleName.ADMIN)),
    db: Session = Depends(get_db),
) -> dict:
    """List open complaints that have exceeded their category SLA target."""
    complaints = db.scalars(select(Complaint)).all()
    items = find_sla_overdue_complaints(complaints)
    return {"count": len(items), "items": items}


@router.post("/duplicates/{duplicate_id}/dismiss")
def dismiss_duplicate_candidate(
    duplicate_id: uuid.UUID,
    admin: User = Depends(require_roles(UserRoleName.ADMIN)),
    db: Session = Depends(get_db),
) -> dict:
    """Dismiss a flagged duplicate candidate as a distinct complaint."""
    dup = db.get(DuplicateCandidate, duplicate_id)
    if not dup:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Duplicate candidate not found.")
    dup.status = DuplicateStatus.DISMISSED.value
    dup.reviewed_by_id = admin.id
    dup.review_note = "Dismissed by administrator."
    record_audit_log(
        db,
        actor_id=admin.id,
        action="admin.duplicate_dismissed",
        resource_type="duplicate_candidate",
        resource_id=str(dup.id),
    )
    db.commit()
    return {"status": "dismissed", "id": str(dup.id)}
