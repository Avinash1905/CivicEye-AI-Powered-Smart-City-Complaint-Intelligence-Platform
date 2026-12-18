"""Pydantic schemas for complaints, AI endpoints, assignments, feedback, and analytics."""

from datetime import datetime
from typing import Any, Optional
import uuid

from pydantic import BaseModel, ConfigDict, Field


class CategoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    slug: str
    name: str
    description: Optional[str] = None
    department: str
    sla_hours: int
    default_priority: str
    icon: Optional[str] = None
    is_active: bool


class CategoryCreate(BaseModel):
    slug: str = Field(min_length=2, max_length=64)
    name: str = Field(min_length=2, max_length=120)
    description: Optional[str] = None
    department: str = Field(min_length=2, max_length=120)
    sla_hours: int = Field(default=48, ge=1, le=720)
    default_priority: str = "medium"
    icon: Optional[str] = None


class ComplaintCreateRequest(BaseModel):
    title: str = Field(min_length=5, max_length=200)
    description: str = Field(min_length=10, max_length=5000)
    category_id: Optional[uuid.UUID] = None
    category_slug: Optional[str] = None
    latitude: float = Field(ge=-90.0, le=90.0)
    longitude: float = Field(ge=-180.0, le=180.0)
    address: Optional[str] = Field(default=None, max_length=255)
    landmark: Optional[str] = Field(default=None, max_length=200)
    ward_or_zone: Optional[str] = Field(default=None, max_length=120)
    is_anonymous_public: bool = True


class ComplaintMediaOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    media_type: str
    file_name: str
    file_path: str
    mime_type: str
    file_size_bytes: int
    exif_latitude: Optional[float] = None
    exif_longitude: Optional[float] = None
    created_at: datetime


class StatusHistoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    from_status: Optional[str] = None
    to_status: str
    note: Optional[str] = None
    is_internal: bool
    created_at: datetime


class AssignmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    worker_id: uuid.UUID
    worker_name: Optional[str] = None
    worker_employee_code: Optional[str] = None
    is_active: bool
    instructions: Optional[str] = None
    resolution_notes: Optional[str] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    created_at: datetime


class FeedbackCreateRequest(BaseModel):
    rating: int = Field(ge=1, le=5)
    comment: Optional[str] = Field(default=None, max_length=2000)
    was_resolved_satisfactorily: bool = True


class FeedbackOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    rating: int
    comment: Optional[str] = None
    was_resolved_satisfactorily: bool
    created_at: datetime


class ComplaintOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    tracking_code: str
    citizen_id: uuid.UUID
    category: CategoryOut
    title: str
    description: str
    status: str
    priority: str
    severity_score: float
    is_priority_overridden: bool
    latitude: float
    longitude: float
    address: Optional[str] = None
    landmark: Optional[str] = None
    ward_or_zone: Optional[str] = None
    is_anonymous_public: bool
    is_demo_data: bool
    resolved_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    media: list[ComplaintMediaOut] = []
    status_history: list[StatusHistoryOut] = []
    assignments: list[AssignmentOut] = []
    feedback: Optional[FeedbackOut] = None


class ComplaintListResponse(BaseModel):
    items: list[ComplaintOut]
    total: int
    skip: int
    limit: int


class StatusUpdateRequest(BaseModel):
    status: str
    note: Optional[str] = Field(default=None, max_length=1000)
    is_internal: bool = False


class AssignWorkerRequest(BaseModel):
    worker_id: uuid.UUID
    instructions: Optional[str] = Field(default=None, max_length=1000)


class SeverityOverrideRequest(BaseModel):
    priority: str
    severity_score: float = Field(ge=0.0, le=100.0)
    note: Optional[str] = Field(default=None, max_length=500)


class AIClassifyRequest(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    description: str = Field(min_length=5, max_length=5000)
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    filename_hint: Optional[str] = None


class DuplicateCheckRequest(BaseModel):
    title: str
    description: str
    latitude: float = Field(ge=-90.0, le=90.0)
    longitude: float = Field(ge=-180.0, le=180.0)
    category_slug: str = "other_safety"
    max_distance_meters: float = Field(default=500.0, ge=50.0, le=5000.0)


class WorkerSummaryOut(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    full_name: str
    email: str
    employee_code: str
    department: str
    assigned_zone: str
    specialization: Optional[str] = None
    is_available: bool
    active_task_count: int


class NotificationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    complaint_id: Optional[uuid.UUID] = None
    notification_type: str
    title: str
    message: str
    is_read: bool
    created_at: datetime


class AuditLogOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    actor_id: Optional[uuid.UUID] = None
    action: str
    resource_type: str
    resource_id: Optional[str] = None
    details: dict[str, Any]
    ip_address: Optional[str] = None
    created_at: datetime
