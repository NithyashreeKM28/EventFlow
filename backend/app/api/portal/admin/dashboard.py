from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.portal_security import require_portal_role
from app.models import Booking, Event, EventStatus, Payment, PaymentStatus, Role, User, Venue


router = APIRouter(prefix="/api/portal/admin", tags=["portal admin dashboard"])
admin_user = require_portal_role(Role.admin, Role.super_admin)


@router.get("/stats")
async def stats(user: User = Depends(admin_user), db: AsyncSession = Depends(get_db)):
    event_stmt = select(func.count(Event.id)).join(Event.venue)
    booking_stmt = select(func.count(Booking.id)).join(Event, Event.id == Booking.event_id).join(Venue, Venue.id == Event.venue_id)
    revenue_stmt = select(func.coalesce(func.sum(Payment.amount), 0)).join(Booking, Booking.id == Payment.booking_id).join(Event, Event.id == Booking.event_id).join(Venue, Venue.id == Event.venue_id).where(Payment.status == PaymentStatus.success)
    if user.role == Role.admin and user.assigned_region:
        event_stmt = event_stmt.where(Venue.city.in_(user.assigned_region))
        booking_stmt = booking_stmt.where(Venue.city.in_(user.assigned_region))
        revenue_stmt = revenue_stmt.where(Venue.city.in_(user.assigned_region))
    total_events = (await db.execute(event_stmt)).scalar_one()
    total_users = (await db.execute(select(func.count(User.id)))).scalar_one()
    total_bookings = (await db.execute(booking_stmt)).scalar_one()
    revenue = (await db.execute(revenue_stmt)).scalar_one()
    active_stmt = select(func.count(Event.id)).join(Event.venue).where(Event.status == EventStatus.published)
    cancelled_stmt = select(func.count(Event.id)).join(Event.venue).where(Event.status == EventStatus.cancelled)
    if user.role == Role.admin and user.assigned_region:
        active_stmt = active_stmt.where(Venue.city.in_(user.assigned_region))
        cancelled_stmt = cancelled_stmt.where(Venue.city.in_(user.assigned_region))
    active_events = (await db.execute(active_stmt)).scalar_one()
    cancelled_events = (await db.execute(cancelled_stmt)).scalar_one()
    return {
        "total_events": total_events,
        "active_events": active_events,
        "cancelled_events": cancelled_events,
        "total_users": total_users,
        "total_bookings": total_bookings,
        "revenue": float(revenue),
    }
