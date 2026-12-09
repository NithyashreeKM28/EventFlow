from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from jose import JWTError
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.deps import get_current_user
from app.models import AccessPolicy, Booking, BookingStatus, Event, EventSeat, EventStatus, Payment, PaymentStatus, ReservationStatus, SeatingMode, TicketType, User, VenueTable, Waitlist
from app.schemas import BookingCreate, BookingOut, VerifyTicketRequest, VerifyTicketResponse
from app.services.tickets import decode_ticket_jwt, local_pdf_url, make_ticket_jwt
from app.services.reservations import decode_hold_token

router = APIRouter(prefix="/tickets", tags=["tickets"])


def booking_options():
    return [
        selectinload(Booking.event).selectinload(Event.venue),
        selectinload(Booking.event).selectinload(Event.ticket_types),
        selectinload(Booking.event).selectinload(Event.access_policy),
        selectinload(Booking.event).selectinload(Event.type_details),
        selectinload(Booking.event).selectinload(Event.venue_tables),
        selectinload(Booking.ticket_type),
        selectinload(Booking.reserved_table),
        selectinload(Booking.reserved_seats),
    ]


def check_access(policy: AccessPolicy | None, user: User, college_id: str | None) -> None:
    if not policy or policy.policy_type == "public":
        return
    if policy.require_college_id and not (college_id or user.college_id):
        raise HTTPException(status_code=403, detail="College ID is required for this event")
    if policy.policy_type == "college_only":
        allowed = {x.strip().lower() for x in policy.allowed_college_names.split(",") if x.strip()}
        if allowed and (user.college_name or "").lower() not in allowed:
            raise HTTPException(status_code=403, detail=policy.notes or "This event is restricted to selected colleges")
    if policy.policy_type == "domain_whitelist":
        allowed_domains = {x.strip().lower().lstrip("@") for x in policy.allowed_email_domains.split(",") if x.strip()}
        domain = user.email.split("@")[-1].lower()
        if allowed_domains and domain not in allowed_domains:
            raise HTTPException(status_code=403, detail="Your email domain is not allowed for this event")


@router.post("/book", response_model=BookingOut, status_code=201)
async def book_ticket(payload: BookingCreate, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    ticket = await db.get(
        TicketType,
        payload.ticket_type_id,
        options=[
            selectinload(TicketType.event).selectinload(Event.venue),
            selectinload(TicketType.event).selectinload(Event.ticket_types),
            selectinload(TicketType.event).selectinload(Event.access_policy),
        ],
    )
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket type not found")
    event_end = ticket.event.end_at if ticket.event.end_at.tzinfo else ticket.event.end_at.replace(tzinfo=timezone.utc)
    if ticket.event.status != EventStatus.published or event_end < datetime.now(timezone.utc):
        raise HTTPException(status_code=409, detail="This event is no longer available for booking")
    if payload.quantity > ticket.max_per_user:
        raise HTTPException(status_code=400, detail=f"Maximum {ticket.max_per_user} tickets per user")
    check_access(ticket.event.access_policy, user, payload.college_id)
    held_seats: list[EventSeat] = []
    held_table: VenueTable | None = None
    if ticket.event.seating_mode != SeatingMode.none:
        if not payload.hold_token:
            raise HTTPException(status_code=422, detail="A valid seat hold is required")
        try:
            hold = decode_hold_token(payload.hold_token)
        except ValueError as exc:
            raise HTTPException(status_code=409, detail=str(exc)) from exc
        if hold.get("event_id") != ticket.event_id:
            raise HTTPException(status_code=409, detail="Seat hold belongs to a different event")
        if ticket.event.seating_mode == SeatingMode.reserved_seats:
            held_seats = (await db.execute(
                select(EventSeat).where(
                    EventSeat.event_id == ticket.event_id,
                    EventSeat.hold_token_id == hold["hold_id"],
                    EventSeat.status == ReservationStatus.held,
                ).with_for_update()
            )).scalars().all()
            if len(held_seats) != payload.quantity:
                raise HTTPException(status_code=409, detail="Held seat count must match ticket quantity")
            if set(hold.get("seat_ids", [])) != {seat.id for seat in held_seats}:
                raise HTTPException(status_code=409, detail="Held seats do not match this reservation")
        else:
            held_table = (await db.execute(
                select(VenueTable).where(
                    VenueTable.event_id == ticket.event_id,
                    VenueTable.hold_token_id == hold["hold_id"],
                    VenueTable.status == ReservationStatus.held,
                ).with_for_update()
            )).scalar_one_or_none()
            if not held_table or (payload.reserved_table_id and payload.reserved_table_id != held_table.id):
                raise HTTPException(status_code=409, detail="Table hold is unavailable")
            if hold.get("table_id") != held_table.id:
                raise HTTPException(status_code=409, detail="Held table does not match this reservation")

    # This update is atomic at the database level and prevents overselling.
    result = await db.execute(
        select(TicketType)
        .where(TicketType.id == ticket.id)
        .where(TicketType.seats_booked + payload.quantity <= TicketType.total_seats)
        .with_for_update()
    )
    locked_ticket = result.scalar_one_or_none()
    if not locked_ticket:
        position = (await db.execute(select(func.count(Waitlist.id)).where(Waitlist.ticket_type_id == ticket.id))).scalar_one() + 1
        db.add(Waitlist(user_id=user.id, event_id=ticket.event_id, ticket_type_id=ticket.id, position=position))
        await db.commit()
        raise HTTPException(status_code=409, detail=f"Sold out. Added to waitlist position {position}.")

    locked_ticket.seats_booked += payload.quantity
    booking = Booking(
        user_id=user.id,
        event_id=locked_ticket.event_id,
        ticket_type_id=locked_ticket.id,
        quantity=payload.quantity,
        total_price=float(locked_ticket.price) * payload.quantity,
        status=BookingStatus.confirmed,
        reserved_table_id=held_table.id if held_table else None,
        seat_preferences={**(payload.seat_preferences or {}), "seats": [seat.label for seat in held_seats]} if held_seats else payload.seat_preferences,
    )
    db.add(booking)
    await db.flush()
    for seat in held_seats:
        seat.status = ReservationStatus.reserved
        seat.booking_id = booking.id
        seat.hold_token_id = None
        seat.held_until = None
    if held_table:
        held_table.status = ReservationStatus.reserved
        held_table.hold_token_id = None
        held_table.held_until = None
    booking.event = ticket.event
    booking.ticket_type = locked_ticket
    booking.qr_token = make_ticket_jwt(booking, seat_labels=[seat.label for seat in held_seats], table_id=held_table.id if held_table else None)
    booking.pdf_url = local_pdf_url(booking.id)
    db.add(Payment(booking_id=booking.id, gateway=payload.gateway, amount=booking.total_price, status=PaymentStatus.success, paid_at=datetime.now(timezone.utc)))
    await db.commit()
    booking_id = booking.id
    db.expunge_all()
    fresh = (await db.execute(select(Booking).options(*booking_options()).where(Booking.id == booking_id))).scalars().unique().one()
    return fresh


@router.post("/verify", response_model=VerifyTicketResponse)
async def verify_ticket(payload: VerifyTicketRequest, db: AsyncSession = Depends(get_db)):
    try:
        decoded = decode_ticket_jwt(payload.qr_token)
    except JWTError:
        return VerifyTicketResponse(valid=False, message="Invalid or expired QR")
    booking = await db.get(Booking, decoded["booking_id"])
    if not booking or booking.event_id != payload.event_id:
        return VerifyTicketResponse(valid=False, message="Wrong event or booking not found")
    if booking.status == BookingStatus.used:
        return VerifyTicketResponse(valid=False, message="Ticket already used", booking_id=booking.id)
    if booking.status != BookingStatus.confirmed:
        return VerifyTicketResponse(valid=False, message="Booking is not active", booking_id=booking.id)
    booking.status = BookingStatus.used
    await db.commit()
    return VerifyTicketResponse(valid=True, message="Ticket checked in", booking_id=booking.id)


@router.get("/{booking_id}", response_model=BookingOut)
async def get_ticket(booking_id: str, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    booking = await db.get(Booking, booking_id, options=booking_options())
    if not booking or booking.user_id != user.id:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return booking


@router.get("/{booking_id}/download")
async def download_ticket(booking_id: str):
    return {"message": "PDF generation stub", "booking_id": booking_id, "note": "Reserved seats and table details are stored on the booking for the PDF worker."}
