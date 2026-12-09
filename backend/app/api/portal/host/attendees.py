from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.portal_security import require_portal_role
from app.models import Booking, Event, Role, User


router = APIRouter(prefix="/api/portal/host/attendees", tags=["portal host attendees"])
host_user = require_portal_role(Role.host, Role.organizer)


@router.get("/{event_id}")
async def attendees(event_id: str, user: User = Depends(host_user), db: AsyncSession = Depends(get_db)):
    event = await db.get(Event, event_id)
    if not event or event.organizer_id != user.id:
        raise HTTPException(status_code=404, detail="Event not found")
    bookings = (await db.execute(select(Booking).options(selectinload(Booking.user), selectinload(Booking.ticket_type)).where(Booking.event_id == event_id))).scalars().all()
    return {
        "event_id": event_id,
        "attendees": [
            {
                "booking_id": booking.id,
                "name": booking.user.name,
                "email": booking.user.email,
                "phone": booking.user.phone,
                "ticket_type": booking.ticket_type.name,
                "quantity": booking.quantity,
                "status": booking.status.value,
                "booked_at": booking.booked_at,
            }
            for booking in bookings
        ],
    }


@router.get("/{event_id}/export")
async def export_attendees(event_id: str, user: User = Depends(host_user), db: AsyncSession = Depends(get_db)):
    event = await db.get(Event, event_id)
    if not event or event.organizer_id != user.id:
        raise HTTPException(status_code=404, detail="Event not found")
    return {"event_id": event_id, "download_url": None, "message": "CSV export placeholder"}
