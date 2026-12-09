from fastapi import APIRouter, Depends
from pydantic import BaseModel

from app.core.portal_security import require_portal_role
from app.models import Role, User


router = APIRouter(prefix="/api/portal/admin/notifications", tags=["portal admin notifications"])


class NotificationRequest(BaseModel):
    city: str
    subject: str
    message: str


@router.post("")
async def send_notification(payload: NotificationRequest, _: User = Depends(require_portal_role(Role.admin, Role.super_admin))):
    return {"queued": True, "city": payload.city}
