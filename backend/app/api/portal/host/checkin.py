from fastapi import APIRouter, Depends, HTTPException
from jose import JWTError
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.portal_security import require_portal_role
from app.models import Booking, BookingStatus, Event, Role, User
from app.services.tickets import decode_ticket_jwt


router = APIRouter(prefix="/api/portal/host/checkin", tags=["portal host checkin"])


class CheckInRequest(BaseModel):
    event_id: str
    qr_token: str | None = None
    booking_id: str | None = None


@router.post("")
async def check_in(
    payload: CheckInRequest,
    user: User = Depends(require_portal_role(Role.host, Role.organizer)),
    db: AsyncSession = Depends(get_db),
):
    event = await db.get(Event, payload.event_id)
    if not event or event.organizer_id != user.id:
        raise HTTPException(status_code=404, detail="Event not found")
    booking_id = payload.booking_id
    if payload.qr_token:
        try:
            booking_id = decode_ticket_jwt(payload.qr_token)["booking_id"]
        except JWTError:
            return {"valid": False, "message": "Invalid or expired QR"}
    if not booking_id:
        raise HTTPException(status_code=422, detail="QR token or booking ID is required")
    booking = await db.get(Booking, booking_id)
    if not booking or booking.event_id != event.id:
        return {"valid": False, "message": "Booking does not belong to this event"}
    if booking.status == BookingStatus.used:
        return {"valid": False, "message": "Ticket already checked in"}
    if booking.status != BookingStatus.confirmed:
        return {"valid": False, "message": "Booking is not active"}
    booking.status = BookingStatus.used
    await db.commit()
    return {"valid": True, "message": "Ticket checked in", "booking_id": booking.id}
