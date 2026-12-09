from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.portal_security import require_portal_role
from app.models import Booking, BookingStatus, Event, EventStatus, Payment, PaymentStatus, Role, User


router = APIRouter(prefix="/api/portal/host/analytics", tags=["portal host analytics"])


@router.get("")
async def analytics(user: User = Depends(require_portal_role(Role.host, Role.organizer)), db: AsyncSession = Depends(get_db)):
    event_count = (await db.execute(select(func.count(Event.id)).where(Event.organizer_id == user.id))).scalar_one()
    booking_count = (
        await db.execute(select(func.count(Booking.id)).join(Event, Event.id == Booking.event_id).where(Event.organizer_id == user.id))
    ).scalar_one()
    active_events = (await db.execute(
        select(func.count(Event.id)).where(Event.organizer_id == user.id, Event.status == EventStatus.published)
    )).scalar_one()
    attendees = (await db.execute(
        select(func.coalesce(func.sum(Booking.quantity), 0))
        .join(Event, Event.id == Booking.event_id)
        .where(Event.organizer_id == user.id, Booking.status.in_([BookingStatus.confirmed, BookingStatus.used]))
    )).scalar_one()
    revenue = (await db.execute(
        select(func.coalesce(func.sum(Payment.amount), 0))
        .join(Booking, Booking.id == Payment.booking_id)
        .join(Event, Event.id == Booking.event_id)
        .where(Event.organizer_id == user.id, Payment.status == PaymentStatus.success)
    )).scalar_one()
    return {
        "events": event_count,
        "active_events": active_events,
        "bookings": booking_count,
        "attendees": int(attendees),
        "revenue": float(revenue),
        "sales_series": [],
        "demographics": [],
    }
