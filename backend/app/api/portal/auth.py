import hashlib
import uuid
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel, EmailStr
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.database import get_db
from app.core.portal_security import create_portal_access_token, create_portal_refresh_token, get_portal_user, request_ip, verify_portal_token
from app.core.security import hash_password, verify_password
from app.models import PortalLoginAttempt, PortalSession, Role, User


router = APIRouter(prefix="/api/portal/auth", tags=["portal auth"])
settings = get_settings()


class PortalLoginRequest(BaseModel):
    email: EmailStr
    password: str
    portal: str


class PortalRefreshRequest(BaseModel):
    refresh_token: str


class PortalLogoutRequest(BaseModel):
    refresh_token: str | None = None


class PortalForgotPasswordRequest(BaseModel):
    email: EmailStr
    portal: str


class PortalResetPasswordRequest(BaseModel):
    token: str
    password: str


def refresh_hash(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def allowed_roles(portal: str) -> set[Role]:
    if portal == "admin":
        return {Role.admin, Role.super_admin}
    if portal == "host":
        return {Role.host, Role.organizer}
    raise HTTPException(status_code=422, detail="Unknown portal")


def public_user(user: User) -> dict:
    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "role": user.role.value,
        "assigned_region": user.assigned_region,
        "host_status": user.host_status.value if user.host_status else None,
        "host_profile": user.host_profile,
        "onboarding_complete": user.onboarding_complete,
    }


@router.post("/login")
async def login(payload: PortalLoginRequest, request: Request, db: AsyncSession = Depends(get_db)):
    user = (await db.execute(select(User).where(User.email == payload.email.lower()))).scalar_one_or_none()
    success = bool(user and verify_password(payload.password, user.password_hash) and user.role in allowed_roles(payload.portal))
    db.add(PortalLoginAttempt(email=payload.email.lower(), portal_scope=payload.portal, ip=request_ip(request), success=success))
    if not success or not user:
        await db.commit()
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid portal credentials")

    session_id = str(uuid.uuid4())
    access_token = create_portal_access_token(user, payload.portal, session_id)
    refresh_token = create_portal_refresh_token(user, payload.portal, session_id)
    db.add(
        PortalSession(
            id=session_id,
            user_id=user.id,
            scope=payload.portal,
            refresh_token_hash=refresh_hash(refresh_token),
            device_info=request.headers.get("user-agent"),
            expires_at=datetime.now(timezone.utc) + timedelta(days=settings.portal_session_max_days),
        )
    )
    await db.commit()
    return {"access_token": access_token, "refresh_token": refresh_token, "token_type": "bearer", "user": public_user(user)}


@router.post("/refresh")
async def refresh(payload: PortalRefreshRequest, db: AsyncSession = Depends(get_db)):
    token_payload = verify_portal_token(payload.refresh_token, token_type="refresh")
    session = await db.get(PortalSession, token_payload["sid"])
    if not session or session.is_revoked or session.refresh_token_hash != refresh_hash(payload.refresh_token):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Portal session expired")
    user = await db.get(User, token_payload["sub"])
    if not user or user.banned:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Portal user unavailable")
    access_token = create_portal_access_token(user, session.scope, session.id)
    refresh_token = create_portal_refresh_token(user, session.scope, session.id)
    session.refresh_token_hash = refresh_hash(refresh_token)
    session.expires_at = datetime.now(timezone.utc) + timedelta(days=settings.portal_session_max_days)
    await db.commit()
    return {"access_token": access_token, "refresh_token": refresh_token, "token_type": "bearer", "user": public_user(user)}


@router.post("/logout")
async def logout(payload: PortalLogoutRequest, user: User = Depends(get_portal_user), db: AsyncSession = Depends(get_db)):
    if payload.refresh_token:
        try:
            token_payload = verify_portal_token(payload.refresh_token, token_type="refresh")
            session = await db.get(PortalSession, token_payload["sid"])
            if session and session.user_id == user.id:
                session.is_revoked = True
        except HTTPException:
            pass
    await db.commit()
    return {"message": "Portal session revoked"}


@router.post("/forgot-password")
async def forgot_password(payload: PortalForgotPasswordRequest):
    return {"message": f"Portal password reset link queued for {payload.portal}"}


@router.post("/reset-password")
async def reset_password(payload: PortalResetPasswordRequest, user: User = Depends(get_portal_user), db: AsyncSession = Depends(get_db)):
    user.password_hash = hash_password(payload.password)
    await db.commit()
    return {"message": "Password updated"}


@router.get("/me")
async def me(user: User = Depends(get_portal_user)):
    return public_user(user)
