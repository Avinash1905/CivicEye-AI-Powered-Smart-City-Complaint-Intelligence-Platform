"""Domain enumerations for CivicEye models and schemas."""

from enum import Enum


class UserRoleName(str, Enum):
    CITIZEN = "citizen"
    ADMIN = "admin"
    WORKER = "worker"


class ComplaintStatus(str, Enum):
    SUBMITTED = "submitted"
    UNDER_REVIEW = "under_review"
    ASSIGNED = "assigned"
    IN_PROGRESS = "in_progress"
    RESOLVED = "resolved"
    REJECTED = "rejected"
    REOPENED = "reopened"


class PriorityLevel(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class MediaType(str, Enum):
    IMAGE = "image"
    VIDEO = "video"
    AUDIO = "audio"
    BEFORE_PHOTO = "before_photo"
    AFTER_PHOTO = "after_photo"


class DuplicateStatus(str, Enum):
    PENDING_REVIEW = "pending_review"
    CONFIRMED_DUPLICATE = "confirmed_duplicate"
    DISMISSED = "dismissed"


class NotificationType(str, Enum):
    COMPLAINT_SUBMITTED = "complaint_submitted"
    COMPLAINT_ASSIGNED = "complaint_assigned"
    STATUS_CHANGED = "status_changed"
    WORKER_PROGRESS = "worker_progress"
    COMPLAINT_RESOLVED = "complaint_resolved"
    COMPLAINT_REOPENED = "complaint_reopened"
    SYSTEM_ALERT = "system_alert"
