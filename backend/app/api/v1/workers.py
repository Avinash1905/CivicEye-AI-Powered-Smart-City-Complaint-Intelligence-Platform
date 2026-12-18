"""Field worker profile listing and task management endpoints."""

from datetime import datetime, timezone
import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.dependencies import require_roles
from app.database.session import get_db
from app.models.complaint import Complaint, ComplaintAssignment, ComplaintStatusHistory
from app.models.enums import ComplaintStatus, NotificationType, UserRoleName
from app.models.user import FieldWorker, User
from app.schemas.complaint import WorkerSummaryOut
from app.services.audit import record_audit_log
from app.services.notifications import create_notification

router = APIRouter(prefix="/workers", tags=["Field Workers"])


class WorkerTaskUpdateRequest(BaseModel):
    status: str
    resolution_notes: str | None = Field(default=None, max_length=2000)


class WorkerAvailabilityRequest(BaseModel):
    is_available: bool
    current_latitude: float | None = Field(default=None, ge=-90.0, le=90.0)
    current_longitude: float | None = Field(default=None, ge=-180.0, le=180.0)


@router.patch("/availability")
def update_worker_availability(
    payload: WorkerAvailabilityRequest,
    worker_user: User = Depends(require_roles(UserRoleName.WORKER)),
    db: Session = Depends(get_db),
) -> dict:
    """Allow a field worker to update availability and optional GPS coordinates."""
    worker = db.scalar(select(FieldWorker).where(FieldWorker.user_id == worker_user.id))
    if not worker:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Field worker profile not found.")
    worker.is_available = payload.is_available
    if payload.current_latitude is not None:
        worker.current_latitude = payload.current_latitude
    if payload.current_longitude is not None:
        worker.current_longitude = payload.current_longitude
    db.commit()
    return {
        "employee_code": worker.employee_code,
        "is_available": worker.is_available,
        "current_latitude": worker.current_latitude,
        "current_longitude": worker.current_longitude,
    }


@router.get("", response_model=list[WorkerSummaryOut])
def list_field_workers(
    _admin: User = Depends(require_roles(UserRoleName.ADMIN)),
    db: Session = Depends(get_db),
) -> list[WorkerSummaryOut]:
    """List all field workers for administrative dispatch."""
    workers = db.scalars(select(FieldWorker).order_by(FieldWorker.employee_code)).all()
    return [
        WorkerSummaryOut(
            id=w.id,
            user_id=w.user_id,
            full_name=w.user.full_name if w.user else "",
            email=w.user.email if w.user else "",
            employee_code=w.employee_code,
            department=w.department,
            assigned_zone=w.assigned_zone,
            specialization=w.specialization,
            is_available=w.is_available,
            active_task_count=w.active_task_count,
        )
        for w in workers
    ]


@router.get("/my-tasks")
def get_my_tasks(
    worker_user: User = Depends(require_roles(UserRoleName.WORKER)),
    db: Session = Depends(get_db),
) -> list[dict]:
    """Return tasks assigned exclusively to the authenticated field worker."""
    worker = db.scalar(select(FieldWorker).where(FieldWorker.user_id == worker_user.id))
    if not worker:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Field worker profile not found.")

    assignments = db.scalars(
        select(ComplaintAssignment)
        .where(ComplaintAssignment.worker_id == worker.id)
        .order_by(ComplaintAssignment.created_at.desc())
    ).all()

    tasks = []
    for a in assignments:
        c = a.complaint
        if not c:
            continue
        tasks.append(
            {
                "assignment_id": str(a.id),
                "is_active": a.is_active,
                "instructions": a.instructions,
                "resolution_notes": a.resolution_notes,
                "started_at": a.started_at.isoformat() if a.started_at else None,
                "completed_at": a.completed_at.isoformat() if a.completed_at else None,
                "complaint": {
                    "id": str(c.id),
                    "tracking_code": c.tracking_code,
                    "title": c.title,
                    "description": c.description,
                    "status": c.status,
                    "priority": c.priority,
                    "severity_score": c.severity_score,
                    "category_name": c.category.name if c.category else "",
                    "latitude": c.latitude,
                    "longitude": c.longitude,
                    "address": c.address,
                    "landmark": c.landmark,
                    "ward_or_zone": c.ward_or_zone,
                    "media": [
                        {
                            "id": str(m.id),
                            "media_type": m.media_type,
                            "file_name": m.file_name,
                            "file_path": m.file_path,
                        }
                        for m in c.media
                    ],
                },
            }
        )
    return tasks


@router.patch("/tasks/{assignment_id}")
def update_worker_task(
    assignment_id: uuid.UUID,
    payload: WorkerTaskUpdateRequest,
    worker_user: User = Depends(require_roles(UserRoleName.WORKER)),
    db: Session = Depends(get_db),
) -> dict:
    """Update progress or mark an assigned task resolved (authorized worker only)."""
    worker = db.scalar(select(FieldWorker).where(FieldWorker.user_id == worker_user.id))
    if not worker:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Field worker profile not found.")

    assignment = db.get(ComplaintAssignment, assignment_id)
    if not assignment or assignment.worker_id != worker.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can only update your own assigned tasks.")

    if payload.status not in {ComplaintStatus.IN_PROGRESS.value, ComplaintStatus.RESOLVED.value}:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Field workers may transition tasks to 'in_progress' or 'resolved'.",
        )

    comp = assignment.complaint
    old_status = comp.status
    comp.status = payload.status
    now = datetime.now(timezone.utc)

    if payload.status == ComplaintStatus.IN_PROGRESS.value and not assignment.started_at:
        assignment.started_at = now
    if payload.resolution_notes:
        assignment.resolution_notes = payload.resolution_notes
    if payload.status == ComplaintStatus.RESOLVED.value:
        assignment.is_active = False
        assignment.completed_at = now
        comp.resolved_at = now
        if worker.active_task_count > 0:
            worker.active_task_count -= 1

    db.add(
        ComplaintStatusHistory(
            complaint_id=comp.id,
            changed_by_id=worker_user.id,
            from_status=old_status,
            to_status=payload.status,
            note=payload.resolution_notes or f"Field worker updated status to {payload.status}.",
            is_internal=False,
        )
    )

    create_notification(
        db,
        user_id=comp.citizen_id,
        complaint_id=comp.id,
        notification_type=(
            NotificationType.COMPLAINT_RESOLVED.value
            if payload.status == ComplaintStatus.RESOLVED.value
            else NotificationType.WORKER_PROGRESS.value
        ),
        title=f"Field Update: {comp.tracking_code}",
        message=f"Status updated to {payload.status.replace('_', ' ')} by field technician.",
    )

    record_audit_log(
        db,
        actor_id=worker_user.id,
        action="worker.task_updated",
        resource_type="complaint",
        resource_id=str(comp.id),
        details={"status": payload.status, "assignment_id": str(assignment.id)},
    )
    db.commit()
    return {"assignment_id": str(assignment.id), "status": comp.status}
