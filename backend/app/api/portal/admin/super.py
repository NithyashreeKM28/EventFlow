from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.portal_security import require_portal_role
from app.models import Booking, Event, Payment, PaymentStatus, Role, User


router = APIRouter(prefix="/api/portal/admin/super", tags=["portal super admin"])
super_user = require_portal_role(Role.super_admin)


@router.get("/stats")
async def stats(_: User = Depends(super_user), db: AsyncSession = Depends(get_db)):
    total_events = (await db.execute(select(func.count(Event.id)))).scalar_one()
    total_users = (await db.execute(select(func.count(User.id)))).scalar_one()
    total_bookings = (await db.execute(select(func.count(Booking.id)))).scalar_one()
    revenue = (await db.execute(select(func.coalesce(func.sum(Payment.amount), 0)).where(Payment.status == PaymentStatus.success))).scalar_one()
    return {"total_events": total_events, "total_users": total_users, "total_bookings": total_bookings, "revenue": float(revenue)}


@router.post("/impersonate/{user_id}")
async def impersonate(user_id: str, _: User = Depends(super_user)):
    return {"impersonation_token": None, "target_user_id": user_id, "message": "Impersonation approval flow placeholder"}
