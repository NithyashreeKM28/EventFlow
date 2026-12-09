from fastapi import APIRouter, Depends

from app.core.portal_security import require_portal_role
from app.models import Role, User


router = APIRouter(prefix="/api/portal/admin/flags", tags=["portal admin flags"])


@router.get("")
async def flags(_: User = Depends(require_portal_role(Role.admin, Role.super_admin))):
    return {"flags": []}
