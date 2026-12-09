from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.portal_security import require_portal_role
from app.models import PortalAuditLog, Role, User


router = APIRouter(prefix="/api/portal/admin/audit", tags=["portal admin audit"])


@router.get("")
async def audit_logs(_: User = Depends(require_portal_role(Role.super_admin)), db: AsyncSession = Depends(get_db)):
    return (await db.execute(select(PortalAuditLog).order_by(PortalAuditLog.created_at.desc()).limit(200))).scalars().all()


@router.get("/export")
async def export_audit(_: User = Depends(require_portal_role(Role.super_admin))):
    return {"download_url": None, "message": "CSV export placeholder"}
