"""User profile and admin user management router."""

import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user, require_roles
from app.database.session import get_db
from app.models.enums import UserRoleName
from app.models.user import Role, User
from app.schemas.auth import UserSummary, UserUpdateRequest
from app.services.audit import record_audit_log

router = APIRouter(prefix="/users", tags=["Users"])


def _to_user_summary(user: User) -> UserSummary:
    return UserSummary(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        phone=user.phone,
        role_name=user.role.name if user.role else UserRoleName.CITIZEN.value,
        is_active=user.is_active,
        is_verified=user.is_verified,
        created_at=user.created_at,
        last_login_at=user.last_login_at,
    )


@router.get("/me", response_model=UserSummary)
def get_my_profile(current_user: User = Depends(get_current_user)) -> UserSummary:
    """Get current user's profile."""
    return _to_user_summary(current_user)


@router.patch("/me", response_model=UserSummary)
def update_my_profile(
    payload: UserUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserSummary:
    """Update current user's editable profile fields."""
    if payload.full_name is not None:
        current_user.full_name = payload.full_name.strip()
    if payload.phone is not None:
        current_user.phone = payload.phone
    db.commit()
    db.refresh(current_user)
    return _to_user_summary(current_user)


@router.get("", response_model=list[UserSummary])
def list_users(
    role: str | None = Query(default=None),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=200),
    _admin: User = Depends(require_roles(UserRoleName.ADMIN)),
    db: Session = Depends(get_db),
) -> list[UserSummary]:
    """List users (Admin only)."""
    stmt = select(User).order_by(User.created_at.desc()).offset(skip).limit(limit)
    if role:
        stmt = stmt.join(Role).where(Role.name == role)
    users = db.scalars(stmt).all()
    return [_to_user_summary(u) for u in users]


@router.patch("/{user_id}", response_model=UserSummary)
def admin_update_user(
    user_id: uuid.UUID,
    payload: UserUpdateRequest,
    admin: User = Depends(require_roles(UserRoleName.ADMIN)),
    db: Session = Depends(get_db),
) -> UserSummary:
    """Update a user's active state or role (Admin only)."""
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

    changes: dict[str, object] = {}
    if payload.full_name is not None:
        user.full_name = payload.full_name.strip()
        changes["full_name"] = user.full_name
    if payload.phone is not None:
        user.phone = payload.phone
        changes["phone"] = user.phone
    if payload.is_active is not None:
        user.is_active = payload.is_active
        changes["is_active"] = user.is_active
    if payload.role_name is not None:
        role = db.scalar(select(Role).where(Role.name == payload.role_name))
        if not role:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid role name.")
        user.role_id = role.id
        changes["role_name"] = role.name

    record_audit_log(
        db,
        actor_id=admin.id,
        action="admin.user_updated",
        resource_type="user",
        resource_id=str(user.id),
        details=changes,
    )
    db.commit()
    db.refresh(user)
    return _to_user_summary(user)
