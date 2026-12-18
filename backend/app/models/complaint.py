"""Complaint, category, media, status history, assignment, and feedback ORM models."""

import uuid
from datetime import datetime
from typing import Optional

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Index, Integer, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base, TimestampMixin
from app.models.enums import ComplaintStatus, MediaType, PriorityLevel


class ComplaintCategory(Base, TimestampMixin):
    """Supported civic complaint categories."""

    __tablename__ = "complaint_categories"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    slug: Mapped[str] = mapped_column(String(64), unique=True, nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    department: Mapped[str] = mapped_column(String(120), nullable=False)
    sla_hours: Mapped[int] = mapped_column(Integer, default=48, nullable=False)
    default_priority: Mapped[str] = mapped_column(String(20), default=PriorityLevel.MEDIUM.value, nullable=False)
    icon: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    complaints: Mapped[list["Complaint"]] = relationship("Complaint", back_populates="category")


class Complaint(Base, TimestampMixin):
    """Core civic complaint record."""

    __tablename__ = "complaints"
    __table_args__ = (
        Index("ix_complaints_status_priority", "status", "priority"),
        Index("ix_complaints_lat_lng", "latitude", "longitude"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    tracking_code: Mapped[str] = mapped_column(String(32), unique=True, nullable=False, index=True)

    citizen_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    category_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("complaint_categories.id", ondelete="RESTRICT"), nullable=False, index=True
    )

    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)

    status: Mapped[str] = mapped_column(
        String(32), default=ComplaintStatus.SUBMITTED.value, nullable=False, index=True
    )
    priority: Mapped[str] = mapped_column(
        String(20), default=PriorityLevel.MEDIUM.value, nullable=False, index=True
    )
    severity_score: Mapped[float] = mapped_column(Float, default=50.0, nullable=False)
    is_priority_overridden: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)
    location_point_wkt: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    address: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    landmark: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    ward_or_zone: Mapped[Optional[str]] = mapped_column(String(120), nullable=True, index=True)

    is_anonymous_public: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_demo_data: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    merged_into_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("complaints.id", ondelete="SET NULL"), nullable=True
    )
    resolved_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    citizen: Mapped["User"] = relationship("User", back_populates="complaints", foreign_keys=[citizen_id])
    category: Mapped["ComplaintCategory"] = relationship("ComplaintCategory", back_populates="complaints", lazy="joined")
    media: Mapped[list["ComplaintMedia"]] = relationship(
        "ComplaintMedia", back_populates="complaint", cascade="all, delete-orphan"
    )
    status_history: Mapped[list["ComplaintStatusHistory"]] = relationship(
        "ComplaintStatusHistory", back_populates="complaint", cascade="all, delete-orphan", order_by="ComplaintStatusHistory.created_at"
    )
    assignments: Mapped[list["ComplaintAssignment"]] = relationship(
        "ComplaintAssignment", back_populates="complaint", cascade="all, delete-orphan"
    )
    feedback: Mapped[Optional["ComplaintFeedback"]] = relationship(
        "ComplaintFeedback", back_populates="complaint", uselist=False, cascade="all, delete-orphan"
    )
    ai_analyses: Mapped[list["AIAnalysisResult"]] = relationship(
        "AIAnalysisResult", back_populates="complaint", cascade="all, delete-orphan"
    )


class ComplaintMedia(Base, TimestampMixin):
    """Uploaded images, videos, voice recordings, and before/after worker photos."""

    __tablename__ = "complaint_media"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    complaint_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("complaints.id", ondelete="CASCADE"), nullable=False, index=True
    )
    uploaded_by_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    media_type: Mapped[str] = mapped_column(String(32), default=MediaType.IMAGE.value, nullable=False)
    file_name: Mapped[str] = mapped_column(String(255), nullable=False)
    file_path: Mapped[str] = mapped_column(String(500), nullable=False)
    mime_type: Mapped[str] = mapped_column(String(100), nullable=False)
    file_size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)
    exif_latitude: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    exif_longitude: Mapped[Optional[float]] = mapped_column(Float, nullable=True)

    complaint: Mapped["Complaint"] = relationship("Complaint", back_populates="media")


class ComplaintStatusHistory(Base, TimestampMixin):
    """Immutable timeline of complaint status transitions."""

    __tablename__ = "complaint_status_history"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    complaint_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("complaints.id", ondelete="CASCADE"), nullable=False, index=True
    )
    changed_by_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    from_status: Mapped[Optional[str]] = mapped_column(String(32), nullable=True)
    to_status: Mapped[str] = mapped_column(String(32), nullable=False)
    note: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    is_internal: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    complaint: Mapped["Complaint"] = relationship("Complaint", back_populates="status_history")


class ComplaintAssignment(Base, TimestampMixin):
    """Assignment of a complaint to a field worker."""

    __tablename__ = "complaint_assignments"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    complaint_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("complaints.id", ondelete="CASCADE"), nullable=False, index=True
    )
    worker_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("field_workers.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    assigned_by_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    instructions: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    resolution_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    started_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    complaint: Mapped["Complaint"] = relationship("Complaint", back_populates="assignments")
    worker: Mapped["FieldWorker"] = relationship("FieldWorker", back_populates="assignments", lazy="joined")


class ComplaintFeedback(Base, TimestampMixin):
    """Citizen satisfaction feedback after complaint resolution."""

    __tablename__ = "complaint_feedback"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    complaint_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("complaints.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    citizen_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    rating: Mapped[int] = mapped_column(Integer, nullable=False)
    comment: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    was_resolved_satisfactorily: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    complaint: Mapped["Complaint"] = relationship("Complaint", back_populates="feedback")
