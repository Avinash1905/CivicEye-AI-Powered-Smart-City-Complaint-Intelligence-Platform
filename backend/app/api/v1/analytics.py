"""Historical and predictive analytics endpoints."""

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ai.predictive import compute_historical_analytics, compute_predictive_insights
from app.core.dependencies import require_roles
from app.database.session import get_db
from app.models.complaint import Complaint
from app.models.enums import UserRoleName
from app.models.user import FieldWorker, User

router = APIRouter(prefix="/analytics", tags=["Analytics"])


@router.get("/public-stats")
def get_public_stats(db: Session = Depends(get_db)) -> dict:
    """Public live statistics for the landing page derived from the database."""
    complaints = db.scalars(select(Complaint)).all()
    worker_count = db.query(FieldWorker).count()
    hist = compute_historical_analytics(complaints)
    demo_count = sum(1 for c in complaints if c.is_demo_data)
    return {
        "total_complaints": hist["total_complaints"],
        "resolved_complaints": hist["resolved_complaints"],
        "active_complaints": hist["active_complaints"],
        "resolution_rate_percent": hist["resolution_rate_percent"],
        "avg_resolution_hours": hist["avg_resolution_hours"],
        "active_field_workers": worker_count,
        "includes_demo_data": demo_count > 0,
    }


@router.get("/summary")
def get_analytics_summary(
    _user: User = Depends(require_roles(UserRoleName.ADMIN, UserRoleName.WORKER)),
    db: Session = Depends(get_db),
) -> dict:
    """Detailed historical analytics for municipal administrators."""
    complaints = db.scalars(select(Complaint)).all()
    return compute_historical_analytics(complaints)


@router.get("/predictive")
def get_predictive_analytics(
    _admin: User = Depends(require_roles(UserRoleName.ADMIN)),
    db: Session = Depends(get_db),
) -> dict:
    """Predictive hotspot forecasts and preventive maintenance recommendations."""
    complaints = db.scalars(select(Complaint)).all()
    return compute_predictive_insights(complaints)
