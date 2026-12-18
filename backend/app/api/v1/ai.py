"""AI classification, vision preview, and duplicate detection endpoints."""

from typing import Optional

from fastapi import APIRouter, Depends, File, Form, UploadFile
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ai.duplicates import find_duplicate_candidates
from app.ai.nlp import analyze_text
from app.ai.severity import compute_severity_score
from app.ai.vision import analyze_image
from app.core.dependencies import get_optional_user
from app.database.session import get_db
from app.models.complaint import Complaint
from app.models.user import User
from app.schemas.complaint import AIClassifyRequest, DuplicateCheckRequest

router = APIRouter(prefix="/ai", tags=["AI Intelligence"])


@router.post("/classify")
def classify_complaint_preview(
    payload: AIClassifyRequest,
    _user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
) -> dict:
    """Run NLP classification, severity prediction, and optional duplicate preview."""
    nlp = analyze_text(payload.title, payload.description)
    vision = analyze_image(None, filename=payload.filename_hint, hint_text=f"{payload.title} {payload.description}")

    nearby_count = 0
    if payload.latitude is not None and payload.longitude is not None:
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
        dups = find_duplicate_candidates(
            target_text=f"{payload.title} {payload.description}",
            target_lat=payload.latitude,
            target_lon=payload.longitude,
            target_category_slug=nlp["predicted_category"],
            existing_complaints=existing_dicts,
        )
        nearby_count = len(dups)
    else:
        dups = []

    severity = compute_severity_score(
        category_slug=nlp["predicted_category"],
        urgency=nlp["urgency"],
        nearby_similar_count=nearby_count,
        safety_keywords_count=len(nlp["severity_indicators"]),
        has_media=bool(payload.filename_hint),
    )

    return {
        "nlp": nlp,
        "vision": vision,
        "severity": severity,
        "potential_duplicates": dups[:5],
    }


@router.post("/classify-image")
async def classify_image_upload(
    file: UploadFile = File(...),
    title: str = Form(default=""),
    description: str = Form(default=""),
) -> dict:
    """Analyze an uploaded image with the vision service (with documented fallback)."""
    content = await file.read()
    vision = analyze_image(content, filename=file.filename, hint_text=f"{title} {description}")
    return vision


@router.post("/duplicates")
def check_duplicates(
    payload: DuplicateCheckRequest,
    db: Session = Depends(get_db),
) -> dict:
    """Search for semantically and spatially similar existing complaints."""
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
    candidates = find_duplicate_candidates(
        target_text=f"{payload.title} {payload.description}",
        target_lat=payload.latitude,
        target_lon=payload.longitude,
        target_category_slug=payload.category_slug,
        existing_complaints=existing_dicts,
        max_distance_meters=payload.max_distance_meters,
    )
    return {
        "count": len(candidates),
        "auto_merged": False,
        "candidates": candidates,
    }
