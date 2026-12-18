"""Complaints CRUD, media upload, status transitions, worker assignment, and feedback."""

from datetime import datetime, timezone
import random
import string
from typing import Optional
import uuid

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.ai.duplicates import find_duplicate_candidates
from app.ai.nlp import analyze_text
from app.ai.severity import compute_severity_score
from app.core.dependencies import get_current_user, require_roles
from app.database.session import get_db
from app.models.complaint import (
    Complaint,
    ComplaintAssignment,
    ComplaintCategory,
    ComplaintFeedback,
    ComplaintMedia,
    ComplaintStatusHistory,
)
from app.models.enums import ComplaintStatus, NotificationType, PriorityLevel, UserRoleName
from app.models.intelligence import AIAnalysisResult, DuplicateCandidate
from app.models.user import FieldWorker, Role, User
from app.schemas.complaint import (
    AssignWorkerRequest,
    AssignmentOut,
    CategoryOut,
    ComplaintCreateRequest,
    ComplaintListResponse,
    ComplaintMediaOut,
    ComplaintOut,
    FeedbackCreateRequest,
    FeedbackOut,
    StatusUpdateRequest,
)
from app.services.audit import record_audit_log
from app.services.media import save_validated_upload
from app.services.notifications import create_notification

router = APIRouter(prefix="/complaints", tags=["Complaints"])


def _generate_tracking_code() -> str:
    suffix = "".join(random.choices(string.digits, k=5))
    year = datetime.now(timezone.utc).year
    return f"CE-{year}-{suffix}"


def _serialize_complaint(comp: Complaint, include_internal: bool = False) -> ComplaintOut:
    history = [
        h for h in comp.status_history if include_internal or not h.is_internal
    ]
    assignments = [
        AssignmentOut(
            id=a.id,
            worker_id=a.worker_id,
            worker_name=a.worker.user.full_name if a.worker and a.worker.user else None,
            worker_employee_code=a.worker.employee_code if a.worker else None,
            is_active=a.is_active,
            instructions=a.instructions,
            resolution_notes=a.resolution_notes,
            started_at=a.started_at,
            completed_at=a.completed_at,
            created_at=a.created_at,
        )
        for a in comp.assignments
    ]
    return ComplaintOut(
        id=comp.id,
        tracking_code=comp.tracking_code,
        citizen_id=comp.citizen_id,
        category=CategoryOut.model_validate(comp.category),
        title=comp.title,
        description=comp.description,
        status=comp.status,
        priority=comp.priority,
        severity_score=comp.severity_score,
        is_priority_overridden=comp.is_priority_overridden,
        latitude=comp.latitude,
        longitude=comp.longitude,
        address=comp.address,
        landmark=comp.landmark,
        ward_or_zone=comp.ward_or_zone,
        is_anonymous_public=comp.is_anonymous_public,
        is_demo_data=comp.is_demo_data,
        resolved_at=comp.resolved_at,
        created_at=comp.created_at,
        updated_at=comp.updated_at,
        media=[ComplaintMediaOut.model_validate(m) for m in comp.media],
        status_history=history,
        assignments=assignments,
        feedback=FeedbackOut.model_validate(comp.feedback) if comp.feedback else None,
    )


@router.get("/categories", response_model=list[CategoryOut])
def list_categories(db: Session = Depends(get_db)) -> list[CategoryOut]:
    """List active complaint categories."""
    cats = db.scalars(
        select(ComplaintCategory).where(ComplaintCategory.is_active.is_(True)).order_by(ComplaintCategory.name)
    ).all()
    return [CategoryOut.model_validate(c) for c in cats]


@router.get("/track/{tracking_code}")
def track_complaint_public(tracking_code: str, db: Session = Depends(get_db)) -> dict:
    """Public privacy-safe complaint status lookup by tracking code."""
    comp = db.scalar(select(Complaint).where(Complaint.tracking_code == tracking_code.strip().upper()))
    if not comp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Tracking code not found.")
    return {
        "tracking_code": comp.tracking_code,
        "title": comp.title,
        "category": comp.category.name if comp.category else "Other",
        "status": comp.status,
        "priority": comp.priority,
        "severity_score": comp.severity_score,
        "ward_or_zone": comp.ward_or_zone,
        "created_at": comp.created_at.isoformat() if comp.created_at else None,
        "resolved_at": comp.resolved_at.isoformat() if comp.resolved_at else None,
        "timeline": [
            {
                "status": h.to_status,
                "note": h.note,
                "created_at": h.created_at.isoformat() if h.created_at else None,
            }
            for h in comp.status_history
            if not h.is_internal
        ],
    }


@router.get("", response_model=ComplaintListResponse)
def list_complaints(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    priority: Optional[str] = Query(default=None),
    category_slug: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    mine: bool = Query(default=False),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ComplaintListResponse:
    """List complaints with role-aware scoping, filtering, and pagination."""
    stmt = select(Complaint)
    role_name = current_user.role.name if current_user.role else UserRoleName.CITIZEN.value

    if mine or role_name == UserRoleName.CITIZEN.value:
        if mine or role_name == UserRoleName.CITIZEN.value:
            # Citizens can view their own complaints in personal list when mine=true,
            # or all non-sensitive complaints; default mine=true for citizen privacy unless admin
            if mine:
                stmt = stmt.where(Complaint.citizen_id == current_user.id)

    if role_name == UserRoleName.WORKER.value and mine:
        worker = db.scalar(select(FieldWorker).where(FieldWorker.user_id == current_user.id))
        if worker:
            stmt = stmt.join(ComplaintAssignment).where(
                ComplaintAssignment.worker_id == worker.id,
                ComplaintAssignment.is_active.is_(True),
            )

    if status_filter:
        stmt = stmt.where(Complaint.status == status_filter)
    if priority:
        stmt = stmt.where(Complaint.priority == priority)
    if category_slug:
        stmt = stmt.join(ComplaintCategory).where(ComplaintCategory.slug == category_slug)
    if search:
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(
            (Complaint.title.ilike(pattern))
            | (Complaint.description.ilike(pattern))
            | (Complaint.tracking_code.ilike(pattern))
            | (Complaint.landmark.ilike(pattern))
        )

    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.scalars(stmt.order_by(Complaint.created_at.desc()).offset(skip).limit(limit)).all()

    include_internal = role_name in {UserRoleName.ADMIN.value, UserRoleName.WORKER.value}
    return ComplaintListResponse(
        items=[_serialize_complaint(c, include_internal=include_internal) for c in rows],
        total=total,
        skip=skip,
        limit=limit,
    )


@router.post("", response_model=ComplaintOut, status_code=status.HTTP_201_CREATED)
def create_complaint(
    payload: ComplaintCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ComplaintOut:
    """Create a new civic complaint with NLP classification, severity scoring, and duplicate check."""
    nlp_result = analyze_text(payload.title, payload.description)

    category: Optional[ComplaintCategory] = None
    if payload.category_id:
        category = db.get(ComplaintCategory, payload.category_id)
    elif payload.category_slug:
        category = db.scalar(select(ComplaintCategory).where(ComplaintCategory.slug == payload.category_slug))
    if not category:
        category = db.scalar(
            select(ComplaintCategory).where(ComplaintCategory.slug == nlp_result["predicted_category"])
        )
    if not category:
        category = db.scalar(select(ComplaintCategory))
    if not category:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No complaint categories configured.")

    existing = db.scalars(select(Complaint).where(Complaint.merged_into_id.is_(None))).all()
    existing_dicts = [
        {
            "id": str(c.id),
            "tracking_code": c.tracking_code,
            "title": c.title,
            "description": c.description,
            "status": c.status,
            "latitude": c.latitude,
            "longitude": c.longitude,
            "category_slug": c.category.slug if c.category else "",
        }
        for c in existing
    ]
    dup_matches = find_duplicate_candidates(
        target_text=f"{payload.title} {payload.description}",
        target_lat=payload.latitude,
        target_lon=payload.longitude,
        target_category_slug=category.slug,
        existing_complaints=existing_dicts,
    )

    sev = compute_severity_score(
        category_slug=category.slug,
        urgency=nlp_result["urgency"],
        nearby_similar_count=len(dup_matches),
        safety_keywords_count=len(nlp_result["severity_indicators"]),
        has_media=False,
    )

    tracking_code = _generate_tracking_code()
    while db.scalar(select(Complaint).where(Complaint.tracking_code == tracking_code)):
        tracking_code = _generate_tracking_code()

    comp = Complaint(
        tracking_code=tracking_code,
        citizen_id=current_user.id,
        category_id=category.id,
        title=payload.title.strip(),
        description=payload.description.strip(),
        status=ComplaintStatus.SUBMITTED.value,
        priority=sev["priority"],
        severity_score=sev["severity_score"],
        latitude=payload.latitude,
        longitude=payload.longitude,
        location_point_wkt=f"POINT({payload.longitude} {payload.latitude})",
        address=payload.address,
        landmark=payload.landmark,
        ward_or_zone=payload.ward_or_zone or "General Zone",
        is_anonymous_public=payload.is_anonymous_public,
        is_demo_data=False,
    )
    db.add(comp)
    db.flush()

    db.add(
        ComplaintStatusHistory(
            complaint_id=comp.id,
            changed_by_id=current_user.id,
            from_status=None,
            to_status=ComplaintStatus.SUBMITTED.value,
            note="Complaint submitted by citizen.",
            is_internal=False,
        )
    )

    db.add(
        AIAnalysisResult(
            complaint_id=comp.id,
            analysis_type="nlp_and_severity",
            model_name=nlp_result["model_name"],
            is_fallback=nlp_result["is_fallback"],
            predicted_category=nlp_result["predicted_category"],
            confidence=nlp_result["confidence"],
            result_payload={"nlp": nlp_result, "severity": sev},
        )
    )

    for match in dup_matches[:5]:
        db.add(
            DuplicateCandidate(
                source_complaint_id=comp.id,
                candidate_complaint_id=uuid.UUID(match["candidate_complaint_id"]),
                similarity_score=match["similarity_score"],
                distance_meters=match["distance_meters"],
                text_similarity=match["text_similarity"],
            )
        )

    # Notify admins
    admins = db.scalars(select(User).join(Role).where(Role.name == UserRoleName.ADMIN.value)).all()
    for admin in admins:
        create_notification(
            db,
            user_id=admin.id,
            complaint_id=comp.id,
            notification_type=NotificationType.COMPLAINT_SUBMITTED.value,
            title=f"New {comp.priority.upper()} Complaint: {comp.tracking_code}",
            message=f"{comp.title} ({category.name})",
        )

    record_audit_log(
        db,
        actor_id=current_user.id,
        action="complaint.created",
        resource_type="complaint",
        resource_id=str(comp.id),
        details={"tracking_code": comp.tracking_code, "priority": comp.priority},
    )
    db.commit()
    db.refresh(comp)
    return _serialize_complaint(comp, include_internal=False)


@router.get("/{complaint_id}/ai-analysis")
def get_complaint_ai_analysis(
    complaint_id: uuid.UUID,
    _user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    """Retrieve stored AI analysis results for a specific complaint."""
    comp = db.get(Complaint, complaint_id)
    if not comp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Complaint not found.")
    return [
        {
            "id": str(a.id),
            "analysis_type": a.analysis_type,
            "model_name": a.model_name,
            "is_fallback": a.is_fallback,
            "predicted_category": a.predicted_category,
            "confidence": a.confidence,
            "result_payload": a.result_payload,
        }
        for a in comp.ai_analyses
    ]


@router.get("/{complaint_id}", response_model=ComplaintOut)
def get_complaint(
    complaint_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ComplaintOut:
    """Get full details for a specific complaint."""
    comp = db.get(Complaint, complaint_id)
    if not comp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Complaint not found.")
    role_name = current_user.role.name if current_user.role else UserRoleName.CITIZEN.value
    include_internal = role_name in {UserRoleName.ADMIN.value, UserRoleName.WORKER.value}
    return _serialize_complaint(comp, include_internal=include_internal)


@router.post("/{complaint_id}/media", response_model=ComplaintMediaOut, status_code=status.HTTP_201_CREATED)
async def upload_complaint_media(
    complaint_id: uuid.UUID,
    media_type: str = Form(default="image"),
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ComplaintMediaOut:
    """Upload validated image, video, audio, or before/after photo for a complaint."""
    comp = db.get(Complaint, complaint_id)
    if not comp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Complaint not found.")

    role_name = current_user.role.name if current_user.role else UserRoleName.CITIZEN.value
    if role_name == UserRoleName.CITIZEN.value and comp.citizen_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cannot upload media to another user's complaint.")

    saved = await save_validated_upload(file, media_type)
    media_row = ComplaintMedia(
        complaint_id=comp.id,
        uploaded_by_id=current_user.id,
        media_type=media_type,
        file_name=str(saved["file_name"]),
        file_path=str(saved["file_path"]),
        mime_type=str(saved["mime_type"]),
        file_size_bytes=int(saved["file_size_bytes"]),
        exif_latitude=saved["exif_latitude"],
        exif_longitude=saved["exif_longitude"],
    )
    db.add(media_row)
    db.commit()
    db.refresh(media_row)
    return ComplaintMediaOut.model_validate(media_row)


@router.patch("/{complaint_id}/status", response_model=ComplaintOut)
def update_complaint_status(
    complaint_id: uuid.UUID,
    payload: StatusUpdateRequest,
    current_user: User = Depends(require_roles(UserRoleName.ADMIN, UserRoleName.WORKER, UserRoleName.CITIZEN)),
    db: Session = Depends(get_db),
) -> ComplaintOut:
    """Transition a complaint status with role validation and audit logging."""
    comp = db.get(Complaint, complaint_id)
    if not comp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Complaint not found.")

    valid_statuses = {s.value for s in ComplaintStatus}
    if payload.status not in valid_statuses:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid complaint status.")

    role_name = current_user.role.name if current_user.role else UserRoleName.CITIZEN.value
    if role_name == UserRoleName.CITIZEN.value:
        if comp.citizen_id != current_user.id or payload.status != ComplaintStatus.REOPENED.value:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Citizens may only reopen their own resolved complaints.")

    old_status = comp.status
    comp.status = payload.status
    if payload.status == ComplaintStatus.RESOLVED.value:
        comp.resolved_at = datetime.now(timezone.utc)
        for a in comp.assignments:
            if a.is_active:
                a.is_active = False
                a.completed_at = comp.resolved_at
                if a.worker and a.worker.active_task_count > 0:
                    a.worker.active_task_count -= 1

    db.add(
        ComplaintStatusHistory(
            complaint_id=comp.id,
            changed_by_id=current_user.id,
            from_status=old_status,
            to_status=payload.status,
            note=payload.note,
            is_internal=payload.is_internal,
        )
    )

    notif_type = (
        NotificationType.COMPLAINT_RESOLVED.value
        if payload.status == ComplaintStatus.RESOLVED.value
        else NotificationType.COMPLAINT_REOPENED.value
        if payload.status == ComplaintStatus.REOPENED.value
        else NotificationType.STATUS_CHANGED.value
    )
    create_notification(
        db,
        user_id=comp.citizen_id,
        complaint_id=comp.id,
        notification_type=notif_type,
        title=f"Status Updated: {comp.tracking_code}",
        message=f"Complaint status changed from {old_status} to {payload.status}.",
    )

    record_audit_log(
        db,
        actor_id=current_user.id,
        action="complaint.status_updated",
        resource_type="complaint",
        resource_id=str(comp.id),
        details={"from": old_status, "to": payload.status, "note": payload.note},
    )
    db.commit()
    db.refresh(comp)
    return _serialize_complaint(comp, include_internal=role_name != UserRoleName.CITIZEN.value)


@router.post("/{complaint_id}/assign", response_model=ComplaintOut)
def assign_worker(
    complaint_id: uuid.UUID,
    payload: AssignWorkerRequest,
    admin: User = Depends(require_roles(UserRoleName.ADMIN)),
    db: Session = Depends(get_db),
) -> ComplaintOut:
    """Assign a field worker to a complaint (Admin only)."""
    comp = db.get(Complaint, complaint_id)
    if not comp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Complaint not found.")

    worker = db.get(FieldWorker, payload.worker_id)
    if not worker:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Field worker not found.")

    for existing_a in comp.assignments:
        existing_a.is_active = False

    assignment = ComplaintAssignment(
        complaint_id=comp.id,
        worker_id=worker.id,
        assigned_by_id=admin.id,
        is_active=True,
        instructions=payload.instructions,
    )
    db.add(assignment)
    worker.active_task_count += 1

    old_status = comp.status
    comp.status = ComplaintStatus.ASSIGNED.value
    db.add(
        ComplaintStatusHistory(
            complaint_id=comp.id,
            changed_by_id=admin.id,
            from_status=old_status,
            to_status=ComplaintStatus.ASSIGNED.value,
            note=f"Assigned to field worker {worker.employee_code}.",
            is_internal=False,
        )
    )

    create_notification(
        db,
        user_id=worker.user_id,
        complaint_id=comp.id,
        notification_type=NotificationType.COMPLAINT_ASSIGNED.value,
        title=f"New Task Assigned: {comp.tracking_code}",
        message=f"{comp.title} ({comp.priority} priority)",
    )
    create_notification(
        db,
        user_id=comp.citizen_id,
        complaint_id=comp.id,
        notification_type=NotificationType.COMPLAINT_ASSIGNED.value,
        title=f"Worker Assigned: {comp.tracking_code}",
        message="A municipal field worker has been assigned to your complaint.",
    )

    record_audit_log(
        db,
        actor_id=admin.id,
        action="complaint.assigned",
        resource_type="complaint",
        resource_id=str(comp.id),
        details={"worker_id": str(worker.id), "employee_code": worker.employee_code},
    )
    db.commit()
    db.refresh(comp)
    return _serialize_complaint(comp, include_internal=True)


@router.post("/{complaint_id}/feedback", response_model=FeedbackOut, status_code=status.HTTP_201_CREATED)
def submit_feedback(
    complaint_id: uuid.UUID,
    payload: FeedbackCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> FeedbackOut:
    """Submit citizen feedback for a resolved complaint."""
    comp = db.get(Complaint, complaint_id)
    if not comp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Complaint not found.")
    if comp.citizen_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the reporting citizen can submit feedback.")
    if comp.status != ComplaintStatus.RESOLVED.value:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Feedback can only be submitted after resolution.")
    if comp.feedback is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Feedback has already been submitted.")

    fb = ComplaintFeedback(
        complaint_id=comp.id,
        citizen_id=current_user.id,
        rating=payload.rating,
        comment=payload.comment,
        was_resolved_satisfactorily=payload.was_resolved_satisfactorily,
    )
    db.add(fb)
    db.commit()
    db.refresh(fb)
    return FeedbackOut.model_validate(fb)
