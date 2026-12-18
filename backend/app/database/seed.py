"""Idempotent database seed script with realistic demonstration data."""

from datetime import datetime, timedelta, timezone
import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models.complaint import (
    Complaint,
    ComplaintAssignment,
    ComplaintCategory,
    ComplaintFeedback,
    ComplaintStatusHistory,
)
from app.models.enums import ComplaintStatus, PriorityLevel, UserRoleName
from app.models.intelligence import AIAnalysisResult, GeographicHotspot, Notification
from app.models.user import FieldWorker, Role, User


CATEGORIES = [
    ("potholes", "Potholes & Damaged Roads", "Road maintenance and asphalt craters", "Public Works & Roads", 48, "high", "construction"),
    ("garbage_accumulation", "Garbage Accumulation", "Overflowing bins and uncollected waste", "Sanitation & Waste", 24, "medium", "trash-2"),
    ("water_leakage", "Water Leakage", "Burst water mains and leaking supply pipes", "Water Supply Board", 24, "high", "droplets"),
    ("drainage_sewage", "Drainage & Sewage", "Blocked storm drains and sewage overflows", "Stormwater & Sewage", 36, "high", "waves"),
    ("broken_streetlights", "Broken Streetlights", "Non-functional or flickering street lighting", "Electrical & Lighting", 48, "medium", "lightbulb-off"),
    ("waterlogging", "Waterlogging & Flooding", "Standing water and flooded intersections", "Emergency Flood Response", 12, "critical", "cloud-rain"),
    ("damaged_infrastructure", "Damaged Public Infrastructure", "Broken railings, footpaths, benches, signage", "Civic Infrastructure", 72, "medium", "landmark"),
    ("other_safety", "Other Public Safety", "General civic hazards and safety issues", "Municipal Operations", 48, "medium", "shield-alert"),
]


def seed_database(db: Session) -> None:
    """Seed roles, demo accounts, categories, complaints, hotspots, and notifications."""
    # 1. Roles
    roles_map: dict[str, Role] = {}
    for role_name, desc in [
        (UserRoleName.CITIZEN.value, "Citizen reporter"),
        (UserRoleName.ADMIN.value, "Municipal administrator"),
        (UserRoleName.WORKER.value, "Field operations worker"),
    ]:
        role = db.scalar(select(Role).where(Role.name == role_name))
        if not role:
            role = Role(name=role_name, description=desc)
            db.add(role)
            db.flush()
        roles_map[role_name] = role

    # 2. Categories
    cat_map: dict[str, ComplaintCategory] = {}
    for slug, name, desc, dept, sla, prio, icon in CATEGORIES:
        cat = db.scalar(select(ComplaintCategory).where(ComplaintCategory.slug == slug))
        if not cat:
            cat = ComplaintCategory(
                slug=slug,
                name=name,
                description=desc,
                department=dept,
                sla_hours=sla,
                default_priority=prio,
                icon=icon,
            )
            db.add(cat)
            db.flush()
        cat_map[slug] = cat

    # 3. Demo Users (clearly labeled demo accounts)
    def _ensure_user(email: str, name: str, role_key: str, password: str) -> User:
        user = db.scalar(select(User).where(User.email == email))
        if not user:
            user = User(
                email=email,
                full_name=name,
                password_hash=hash_password(password),
                role_id=roles_map[role_key].id,
                is_active=True,
                is_verified=True,
            )
            db.add(user)
            db.flush()
        return user

    citizen = _ensure_user("citizen@civiceye.demo", "Aarav Mehta (Demo Citizen)", UserRoleName.CITIZEN.value, "DemoPass123!")
    admin = _ensure_user("admin@civiceye.demo", "Priya Nair (Demo Admin)", UserRoleName.ADMIN.value, "DemoPass123!")
    worker_user_1 = _ensure_user("worker1@civiceye.demo", "Rohan Kulkarni (Field Tech)", UserRoleName.WORKER.value, "DemoPass123!")
    worker_user_2 = _ensure_user("worker2@civiceye.demo", "Elena Alvarez (Field Tech)", UserRoleName.WORKER.value, "DemoPass123!")

    def _ensure_worker(u: User, code: str, dept: str, zone: str, spec: str) -> FieldWorker:
        fw = db.scalar(select(FieldWorker).where(FieldWorker.user_id == u.id))
        if not fw:
            fw = FieldWorker(
                user_id=u.id,
                employee_code=code,
                department=dept,
                assigned_zone=zone,
                specialization=spec,
                is_available=True,
                active_task_count=1,
            )
            db.add(fw)
            db.flush()
        return fw

    fw1 = _ensure_worker(worker_user_1, "FW-101", "Public Works & Roads", "Downtown District", "Road & Drainage Repair")
    fw2 = _ensure_worker(worker_user_2, "FW-102", "Electrical & Water", "North Corridor", "Lighting & Pipeline Maintenance")

    # 4. Demo Complaints (skip if already seeded)
    existing_count = db.query(Complaint).count()
    if existing_count > 0:
        db.commit()
        return

    now = datetime.now(timezone.utc)
    demo_complaints = [
        {
            "tracking_code": "CE-2026-1001",
            "cat": "potholes",
            "title": "Deep pothole near Central Metro Exit 2",
            "description": "Large asphalt crater causing two-wheelers to swerve into oncoming traffic near Central Metro Exit 2.",
            "status": ComplaintStatus.IN_PROGRESS.value,
            "priority": PriorityLevel.HIGH.value,
            "severity": 78.5,
            "lat": 28.6139,
            "lon": 77.2090,
            "address": "Connaught Outer Circle, Block B",
            "landmark": "Central Metro Exit 2",
            "zone": "Downtown District",
            "days_ago": 4,
            "worker": fw1,
        },
        {
            "tracking_code": "CE-2026-1002",
            "cat": "waterlogging",
            "title": "Severe waterlogging at Underpass Junction",
            "description": "Knee-deep stagnant water blocking morning commuter lanes and submerging pedestrian crossing.",
            "status": ComplaintStatus.ASSIGNED.value,
            "priority": PriorityLevel.CRITICAL.value,
            "severity": 91.0,
            "lat": 28.6215,
            "lon": 77.2165,
            "address": "Minto Bridge Underpass",
            "landmark": "Railway Underpass",
            "zone": "Downtown District",
            "days_ago": 2,
            "worker": fw1,
        },
        {
            "tracking_code": "CE-2026-1003",
            "cat": "garbage_accumulation",
            "title": "Overflowing waste bin behind Sector 4 Market",
            "description": "Uncollected commercial garbage piling up on the sidewalk for three days with strong odor.",
            "status": ComplaintStatus.UNDER_REVIEW.value,
            "priority": PriorityLevel.MEDIUM.value,
            "severity": 54.0,
            "lat": 28.6280,
            "lon": 77.2240,
            "address": "Sector 4 Market Lane",
            "landmark": "Behind City Pharmacy",
            "zone": "North Corridor",
            "days_ago": 1,
            "worker": None,
        },
        {
            "tracking_code": "CE-2026-1004",
            "cat": "broken_streetlights",
            "title": "Four consecutive streetlights out on Oak Avenue",
            "description": "Entire 200-meter stretch near Oak Avenue School is pitch dark after 7 PM, creating pedestrian safety risk.",
            "status": ComplaintStatus.RESOLVED.value,
            "priority": PriorityLevel.HIGH.value,
            "severity": 71.0,
            "lat": 28.6062,
            "lon": 77.1985,
            "address": "Oak Avenue, Ward 7",
            "landmark": "Opposite Oak Public School",
            "zone": "North Corridor",
            "days_ago": 9,
            "resolved_days_ago": 6,
            "worker": fw2,
        },
        {
            "tracking_code": "CE-2026-1005",
            "cat": "water_leakage",
            "title": "Main water pipeline leaking continuously at 5th Cross",
            "description": "Clean drinking water gushing from a cracked joint since early morning, eroding the curb.",
            "status": ComplaintStatus.SUBMITTED.value,
            "priority": PriorityLevel.HIGH.value,
            "severity": 74.0,
            "lat": 28.6321,
            "lon": 77.2022,
            "address": "5th Cross, Civic Center",
            "landmark": "Near Municipal Library",
            "zone": "West End",
            "days_ago": 0,
            "worker": None,
        },
        {
            "tracking_code": "CE-2026-1006",
            "cat": "drainage_sewage",
            "title": "Blocked storm drain and manhole overflow",
            "description": "Drainage grate clogged with construction debris causing sewage backflow onto the service road.",
            "status": ComplaintStatus.RESOLVED.value,
            "priority": PriorityLevel.CRITICAL.value,
            "severity": 85.0,
            "lat": 28.6175,
            "lon": 77.2310,
            "address": "Ring Road Service Lane",
            "landmark": "East Bus Terminal",
            "zone": "East Hub",
            "days_ago": 14,
            "resolved_days_ago": 11,
            "worker": fw2,
        },
    ]

    for item in demo_complaints:
        created = now - timedelta(days=item["days_ago"])
        resolved = (
            now - timedelta(days=item["resolved_days_ago"])
            if "resolved_days_ago" in item
            else None
        )
        comp = Complaint(
            tracking_code=item["tracking_code"],
            citizen_id=citizen.id,
            category_id=cat_map[item["cat"]].id,
            title=item["title"],
            description=item["description"],
            status=item["status"],
            priority=item["priority"],
            severity_score=item["severity"],
            latitude=item["lat"],
            longitude=item["lon"],
            location_point_wkt=f"POINT({item['lon']} {item['lat']})",
            address=item["address"],
            landmark=item["landmark"],
            ward_or_zone=item["zone"],
            is_demo_data=True,
            created_at=created,
            updated_at=resolved or created,
            resolved_at=resolved,
        )
        db.add(comp)
        db.flush()

        db.add(
            ComplaintStatusHistory(
                complaint_id=comp.id,
                changed_by_id=citizen.id,
                from_status=None,
                to_status=ComplaintStatus.SUBMITTED.value,
                note="Initial citizen submission (Demo Data).",
                created_at=created,
                updated_at=created,
            )
        )
        if item["status"] != ComplaintStatus.SUBMITTED.value:
            db.add(
                ComplaintStatusHistory(
                    complaint_id=comp.id,
                    changed_by_id=admin.id,
                    from_status=ComplaintStatus.SUBMITTED.value,
                    to_status=item["status"],
                    note=f"Status updated to {item['status']}.",
                    created_at=resolved or (created + timedelta(hours=4)),
                    updated_at=resolved or (created + timedelta(hours=4)),
                )
            )

        if item["worker"] is not None:
            db.add(
                ComplaintAssignment(
                    complaint_id=comp.id,
                    worker_id=item["worker"].id,
                    assigned_by_id=admin.id,
                    is_active=item["status"] != ComplaintStatus.RESOLVED.value,
                    instructions="Inspect site, upload before/after photos, and resolve safely.",
                    resolution_notes="Completed repair and verified drainage flow." if resolved else None,
                    started_at=created + timedelta(hours=5),
                    completed_at=resolved,
                )
            )

        if resolved:
            db.add(
                ComplaintFeedback(
                    complaint_id=comp.id,
                    citizen_id=citizen.id,
                    rating=5,
                    comment="Quick response and clean resolution.",
                    was_resolved_satisfactorily=True,
                )
            )

        db.add(
            AIAnalysisResult(
                complaint_id=comp.id,
                analysis_type="nlp",
                model_name="civiceye-nlp-rule-classifier-v1",
                is_fallback=True,
                predicted_category=item["cat"],
                confidence=0.84,
                result_payload={"note": "Seeded demonstration AI analysis"},
            )
        )

    # 5. Demo Hotspot
    db.add(
        GeographicHotspot(
            zone_name="Downtown District",
            category_slug="waterlogging",
            center_latitude=28.6177,
            center_longitude=77.2127,
            radius_meters=800.0,
            complaint_count=2,
            risk_score=76.5,
            is_prediction=True,
            recommendation="Inspect storm drain inlets before heavy rainfall.",
        )
    )

    # 6. Demo Notification
    db.add(
        Notification(
            user_id=citizen.id,
            notification_type="status_changed",
            title="Complaint CE-2026-1001 In Progress",
            message="Field technician Rohan Kulkarni has started work on your Central Metro pothole report.",
            is_read=False,
        )
    )

    db.commit()
