from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.portal_security import require_portal_role
from app.models import HostApplication, HostApplicationStatus, HostStatus, Role, User


router = APIRouter(prefix="/api/portal/admin/hosts", tags=["portal admin hosts"])
admin_user = require_portal_role(Role.admin, Role.super_admin)


@router.get("")
async def list_hosts(_: User = Depends(admin_user), db: AsyncSession = Depends(get_db)):
    users = (await db.execute(select(User).where(User.role.in_([Role.host, Role.organizer])))).scalars().all()
    applications = (await db.execute(select(HostApplication).order_by(HostApplication.created_at.desc()))).scalars().all()
    return {"hosts": users, "applications": applications}


@router.patch("/applications/{application_id}/{decision}")
async def review_application(application_id: str, decision: str, reviewer: User = Depends(admin_user), db: AsyncSession = Depends(get_db)):
    application = await db.get(HostApplication, application_id)
    if not application or decision not in {"approve", "reject"}:
        raise HTTPException(status_code=404, detail="Application not found")
    application.status = HostApplicationStatus.approved if decision == "approve" else HostApplicationStatus.rejected
    application.reviewed_by = reviewer.id
    application.reviewed_at = datetime.now(timezone.utc)
    if decision == "approve" and application.user_id:
        user = await db.get(User, application.user_id)
        if user:
            user.role = Role.host
            user.host_status = HostStatus.approved
    await db.commit()
    return {"updated": True}
