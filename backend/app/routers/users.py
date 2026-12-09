from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.deps import get_current_user
from app.models import Booking, BookingStatus, Event, ReservationStatus, User
from app.schemas import BookingOut, UserOut

router = APIRouter(prefix="/users", tags=["users"])


@router.get("/profile", response_model=UserOut)
async def profile(user: User = Depends(get_current_user)):
    return user


@router.get("/my-bookings", response_model=list[BookingOut])
async def my_bookings(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    stmt = select(Booking).options(
        selectinload(Booking.event).selectinload(Event.venue),
        selectinload(Booking.event).selectinload(Event.ticket_types),
        selectinload(Booking.event).selectinload(Event.access_policy),
        selectinload(Booking.event).selectinload(Event.type_details),
        selectinload(Booking.event).selectinload(Event.venue_tables),
        selectinload(Booking.ticket_type),
        selectinload(Booking.reserved_table),
        selectinload(Booking.reserved_seats),
    ).where(Booking.user_id == user.id).order_by(Booking.booked_at.desc())
    return (await db.execute(stmt)).scalars().unique().all()


@router.post("/bookings/{booking_id}/cancel", response_model=BookingOut)
async def cancel_booking(booking_id: str, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    booking = await db.get(
        Booking,
        booking_id,
        options=[
            selectinload(Booking.event).selectinload(Event.venue),
            selectinload(Booking.event).selectinload(Event.ticket_types),
            selectinload(Booking.event).selectinload(Event.access_policy),
            selectinload(Booking.event).selectinload(Event.type_details),
            selectinload(Booking.event).selectinload(Event.venue_tables),
            selectinload(Booking.ticket_type),
            selectinload(Booking.reserved_table),
            selectinload(Booking.reserved_seats),
        ],
    )
    if booking and booking.user_id == user.id and booking.status == BookingStatus.confirmed:
        booking.status = BookingStatus.cancelled
        booking.ticket_type.seats_booked = max(0, booking.ticket_type.seats_booked - booking.quantity)
        for seat in booking.reserved_seats:
            seat.status = ReservationStatus.available
            seat.booking_id = None
        if booking.reserved_table:
            booking.reserved_table.status = ReservationStatus.available
            booking.reserved_table_id = None
        await db.commit()
    return booking
