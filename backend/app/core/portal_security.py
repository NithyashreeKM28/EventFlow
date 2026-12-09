from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.database import get_db
from app.core.security import ALGORITHM
from app.models import Role, User


settings = get_settings()
PORTAL_JWT_ISSUER = "eventspot-portal"
portal_bearer = HTTPBearer(auto_error=False)


def _create_portal_token(user: User, scope: str, session_id: str, expires_delta: timedelta, token_type: str) -> str:
    now = datetime.now(timezone.utc)
    return jwt.encode(
        {
            "sub": user.id,
            "email": user.email,
            "role": user.role.value,
            "scope": scope,
            "sid": session_id,
            "iss": PORTAL_JWT_ISSUER,
            "typ": token_type,
            "iat": now,
            "exp": now + expires_delta,
        },
        settings.portal_jwt_secret,
        algorithm=ALGORITHM,
    )


def create_portal_access_token(user: User, scope: str, session_id: str) -> str:
    return _create_portal_token(user, scope, session_id, timedelta(minutes=settings.portal_access_token_minutes), "access")


def create_portal_refresh_token(user: User, scope: str, session_id: str) -> str:
    return _create_portal_token(user, scope, session_id, timedelta(days=settings.portal_session_max_days), "refresh")


def verify_portal_token(token: str, token_type: str = "access") -> dict[str, Any]:
    try:
        payload = jwt.decode(token, settings.portal_jwt_secret, algorithms=[ALGORITHM], issuer=PORTAL_JWT_ISSUER)
    except JWTError as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid portal token") from exc
    if payload.get("typ") != token_type:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid portal token type")
    return payload


async def get_portal_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(portal_bearer),
    db: AsyncSession = Depends(get_db),
) -> User:
    if not credentials:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Portal authentication required")
    payload = verify_portal_token(credentials.credentials)
    user = await db.get(User, payload["sub"])
    if not user or user.banned:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Portal user unavailable")
    return user


def require_portal_role(*roles: Role | str):
    allowed = {role.value if isinstance(role, Role) else str(role) for role in roles}

    async def dependency(user: User = Depends(get_portal_user)) -> User:
        if user.role.value not in allowed:
            raise HTTPException(status_code=403, detail="Portal role required")
        return user

    return dependency


def request_ip(request: Request) -> str | None:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else None
