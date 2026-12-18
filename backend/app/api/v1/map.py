"""Geospatial map endpoints returning GeoJSON FeatureCollections."""

from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ai.duplicates import haversine_meters
from app.database.session import get_db
from app.models.complaint import Complaint, ComplaintCategory

router = APIRouter(prefix="/map", tags=["Geospatial Map"])


@router.get("/complaints")
def get_map_complaints(
    category_slug: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    locality: Optional[str] = Query(default=None),
    start_date: Optional[datetime] = Query(default=None),
    end_date: Optional[datetime] = Query(default=None),
    db: Session = Depends(get_db),
) -> dict:
    """Return complaints as a GeoJSON FeatureCollection for Mapbox / interactive city maps."""
    stmt = select(Complaint).where(Complaint.merged_into_id.is_(None))
    if category_slug:
        stmt = stmt.join(ComplaintCategory).where(ComplaintCategory.slug == category_slug)
    if priority:
        stmt = stmt.where(Complaint.priority == priority)
    if status_filter:
        stmt = stmt.where(Complaint.status == status_filter)
    if locality:
        pattern = f"%{locality.strip()}%"
        stmt = stmt.where(
            (Complaint.address.ilike(pattern))
            | (Complaint.landmark.ilike(pattern))
            | (Complaint.ward_or_zone.ilike(pattern))
        )
    if start_date:
        stmt = stmt.where(Complaint.created_at >= start_date)
    if end_date:
        stmt = stmt.where(Complaint.created_at <= end_date)

    complaints = db.scalars(stmt.order_by(Complaint.created_at.desc())).all()
    features = [
        {
            "type": "Feature",
            "geometry": {
                "type": "Point",
                "coordinates": [c.longitude, c.latitude],
            },
            "properties": {
                "id": str(c.id),
                "tracking_code": c.tracking_code,
                "title": c.title,
                "status": c.status,
                "priority": c.priority,
                "severity_score": c.severity_score,
                "category_slug": c.category.slug if c.category else "other",
                "category_name": c.category.name if c.category else "Other",
                "address": c.address,
                "landmark": c.landmark,
                "ward_or_zone": c.ward_or_zone,
                "is_demo_data": c.is_demo_data,
                "created_at": c.created_at.isoformat() if c.created_at else None,
            },
        }
        for c in complaints
    ]
    return {
        "type": "FeatureCollection",
        "features": features,
        "metadata": {
            "total": len(features),
            "contains_demo_data": any(c.is_demo_data for c in complaints),
        },
    }


@router.get("/nearby")
def get_nearby_complaints(
    latitude: float = Query(ge=-90.0, le=90.0),
    longitude: float = Query(ge=-180.0, le=180.0),
    radius_meters: float = Query(default=1000.0, ge=50.0, le=20000.0),
    db: Session = Depends(get_db),
) -> dict:
    """Discover complaints within a given radius (meters) of coordinates."""
    complaints = db.scalars(select(Complaint).where(Complaint.merged_into_id.is_(None))).all()
    results = []
    for c in complaints:
        dist = haversine_meters(latitude, longitude, c.latitude, c.longitude)
        if dist <= radius_meters:
            results.append(
                {
                    "id": str(c.id),
                    "tracking_code": c.tracking_code,
                    "title": c.title,
                    "status": c.status,
                    "priority": c.priority,
                    "category_name": c.category.name if c.category else "Other",
                    "latitude": c.latitude,
                    "longitude": c.longitude,
                    "distance_meters": round(dist, 1),
                    "is_demo_data": c.is_demo_data,
                }
            )
    results.sort(key=lambda x: x["distance_meters"])
    return {"count": len(results), "items": results}
