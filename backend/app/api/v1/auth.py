"""Authentication router: registration, login, refresh, logout, password reset, verification."""

from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.dependencies import get_current_user
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    generate_secure_token,
    hash_password,
    verify_password,
)
from app.database.session import get_db
from app.models.enums import UserRoleName
from app.models.user import Role, User
from app.schemas.auth import (
    ForgotPasswordRequest,
    MessageResponse,
    RefreshTokenRequest,
    ResetPasswordRequest,
    TokenResponse,
    UserLoginRequest,
    UserRegisterRequest,
    UserSummary,
    VerifyEmailRequest,
)
from app.services.audit import record_audit_log

router = APIRouter(prefix="/auth", tags=["Authentication"])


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


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(
    payload: UserRegisterRequest,
    request: Request,
    db: Session = Depends(get_db),
) -> TokenResponse:
    """Register a new citizen account and issue JWT tokens."""
    normalized_email = payload.email.strip().lower()
    existing = db.scalar(select(User).where(User.email == normalized_email))
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists. Please sign in instead.",
        )

    citizen_role = db.scalar(select(Role).where(Role.name == UserRoleName.CITIZEN.value))
    if not citizen_role:
        citizen_role = Role(name=UserRoleName.CITIZEN.value, description="Registered civic reporter")
        db.add(citizen_role)
        db.flush()

    user = User(
        email=normalized_email,
        full_name=payload.full_name.strip(),
        phone=payload.phone,
        password_hash=hash_password(payload.password),
        role_id=citizen_role.id,
        is_active=True,
        is_verified=False,
        verification_token=generate_secure_token(),
        last_login_at=datetime.now(timezone.utc),
    )
    db.add(user)
    db.flush()

    record_audit_log(
        db,
        actor_id=user.id,
        action="user.registered",
        resource_type="user",
        resource_id=str(user.id),
        details={"email": user.email, "role": citizen_role.name},
        ip_address=request.client.host if request.client else None,
    )
    db.commit()
    db.refresh(user)

    settings = get_settings()
    return TokenResponse(
        access_token=create_access_token(str(user.id), citizen_role.name),
        refresh_token=create_refresh_token(str(user.id), citizen_role.name),
        expires_in=settings.access_token_expire_minutes * 60,
        user=_to_user_summary(user),
    )


@router.post("/login", response_model=TokenResponse)
def login(
    payload: UserLoginRequest,
    request: Request,
    db: Session = Depends(get_db),
) -> TokenResponse:
    """Authenticate user with email and password."""
    normalized_email = payload.email.strip().lower()
    user = db.scalar(select(User).where(User.email == normalized_email))
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="No account found with this email. Please create an account first.",
        )
    if not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect password. Please try again or reset your password.",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is deactivated. Contact an administrator.",
        )

    user.last_login_at = datetime.now(timezone.utc)
    role_name = user.role.name if user.role else UserRoleName.CITIZEN.value

    record_audit_log(
        db,
        actor_id=user.id,
        action="user.login",
        resource_type="user",
        resource_id=str(user.id),
        details={"role": role_name},
        ip_address=request.client.host if request.client else None,
    )
    db.commit()
    db.refresh(user)

    settings = get_settings()
    return TokenResponse(
        access_token=create_access_token(str(user.id), role_name),
        refresh_token=create_refresh_token(str(user.id), role_name),
        expires_in=settings.access_token_expire_minutes * 60,
        user=_to_user_summary(user),
    )


@router.post("/refresh", response_model=TokenResponse)
def refresh_token(
    payload: RefreshTokenRequest,
    db: Session = Depends(get_db),
) -> TokenResponse:
    """Issue a new access and refresh token pair from a valid refresh token."""
    decoded = decode_token(payload.refresh_token)
    if not decoded or decoded.get("type") != "refresh":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token.",
        )

    import uuid

    try:
        user_id = uuid.UUID(str(decoded.get("sub")))
    except (ValueError, TypeError):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Malformed token.")

    user = db.get(User, user_id)
    if not user or not user.is_active:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User unavailable.")

    role_name = user.role.name if user.role else UserRoleName.CITIZEN.value
    settings = get_settings()
    return TokenResponse(
        access_token=create_access_token(str(user.id), role_name),
        refresh_token=create_refresh_token(str(user.id), role_name),
        expires_in=settings.access_token_expire_minutes * 60,
        user=_to_user_summary(user),
    )


@router.post("/logout", response_model=MessageResponse)
def logout(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    """Record user logout event (stateless JWT client-side token discard)."""
    record_audit_log(
        db,
        actor_id=current_user.id,
        action="user.logout",
        resource_type="user",
        resource_id=str(current_user.id),
        ip_address=request.client.host if request.client else None,
    )
    db.commit()
    return MessageResponse(message="Logged out successfully.")


@router.post("/forgot-password", response_model=MessageResponse)
def forgot_password(
    payload: ForgotPasswordRequest,
    db: Session = Depends(get_db),
) -> MessageResponse:
    """Generate a password reset token for an existing account."""
    user = db.scalar(select(User).where(User.email == payload.email.lower()))
    if user:
        user.reset_token = generate_secure_token()
        user.reset_token_expires_at = datetime.now(timezone.utc) + timedelta(hours=1)
        db.commit()
    # Always return generic message to prevent email enumeration
    return MessageResponse(
        message="If an account with that email exists, password reset instructions have been prepared."
    )


@router.post("/reset-password", response_model=MessageResponse)
def reset_password(
    payload: ResetPasswordRequest,
    db: Session = Depends(get_db),
) -> MessageResponse:
    """Reset password using a valid reset token."""
    user = db.scalar(select(User).where(User.reset_token == payload.token))
    if not user or not user.reset_token_expires_at:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid reset token.")

    expires_at = user.reset_token_expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Reset token has expired.")

    user.password_hash = hash_password(payload.new_password)
    user.reset_token = None
    user.reset_token_expires_at = None
    record_audit_log(
        db,
        actor_id=user.id,
        action="user.password_reset",
        resource_type="user",
        resource_id=str(user.id),
    )
    db.commit()
    return MessageResponse(message="Password has been reset successfully.")


@router.post("/verify-email", response_model=MessageResponse)
def verify_email(
    payload: VerifyEmailRequest,
    db: Session = Depends(get_db),
) -> MessageResponse:
    """Verify a user's email address using their verification token."""
    user = db.scalar(select(User).where(User.verification_token == payload.token))
    if not user:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid verification token.")
    user.is_verified = True
    user.verification_token = None
    db.commit()
    return MessageResponse(message="Email verified successfully.")


@router.get("/me", response_model=UserSummary)
def get_me(current_user: User = Depends(get_current_user)) -> UserSummary:
    """Return the authenticated user's profile."""
    return _to_user_summary(current_user)
