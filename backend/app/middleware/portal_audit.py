from datetime import datetime, timezone

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request

from app.core.database import SessionLocal
from app.core.portal_security import request_ip, verify_portal_token
from app.models import PortalAuditLog


class PortalAuditMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        if request.url.path.startswith("/api/portal/") and request.method in {"POST", "PUT", "PATCH", "DELETE"}:
            actor = {}
            auth = request.headers.get("authorization", "")
            if auth.lower().startswith("bearer "):
                try:
                    actor = verify_portal_token(auth.split(" ", 1)[1])
                except Exception:
                    actor = {}
            async with SessionLocal() as db:
                db.add(
                    PortalAuditLog(
                        actor_id=actor.get("sub"),
                        actor_email=actor.get("email"),
                        actor_role=actor.get("role"),
                        action=f"{request.method} {request.url.path}",
                        target_type=request.url.path.strip("/").split("/")[-2] if "/" in request.url.path.strip("/") else None,
                        target_id=request.path_params.get("event_id") or request.path_params.get("user_id") or request.path_params.get("application_id"),
                        changes={"status_code": response.status_code},
                        ip=request_ip(request),
                        created_at=datetime.now(timezone.utc),
                    )
                )
                await db.commit()
        return response
