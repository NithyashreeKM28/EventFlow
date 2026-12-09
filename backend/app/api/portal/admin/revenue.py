from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.portal_security import require_portal_role
from app.models import Payment, PaymentStatus, Role, User


router = APIRouter(prefix="/api/portal/admin/revenue", tags=["portal admin revenue"])
admin_user = require_portal_role(Role.admin, Role.super_admin)


@router.get("")
async def revenue(_: User = Depends(admin_user), db: AsyncSession = Depends(get_db)):
    total = (await db.execute(select(func.coalesce(func.sum(Payment.amount), 0)).where(Payment.status == PaymentStatus.success))).scalar_one()
    return {"total_revenue": float(total), "payouts_pending": 0, "by_host": []}


@router.post("/payouts/trigger")
async def trigger_payouts(_: User = Depends(require_portal_role(Role.super_admin))):
    return {"queued": True}
