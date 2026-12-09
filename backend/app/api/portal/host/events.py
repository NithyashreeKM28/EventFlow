from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.portal_security import require_portal_role
from app.models import Event, EventStatus, EventTypeDetails, Role, TicketType, User, Venue
from app.schemas import EventCreate, EventOut, EventUpdate, SeatMapUpdate, TicketTypeInput
from app.services.seat_maps import apply_seat_map_update


router = APIRouter(prefix="/api/portal/host/events", tags=["portal host events"])
host_user = require_portal_role(Role.host, Role.organizer)


def event_options():
    return [selectinload(Event.venue), selectinload(Event.ticket_types), selectinload(Event.access_policy), selectinload(Event.type_details), selectinload(Event.venue_tables)]


@router.get("", response_model=list[EventOut])
async def list_own_events(user: User = Depends(host_user), db: AsyncSession = Depends(get_db)):
    return (await db.execute(select(Event).options(*event_options()).where(Event.organizer_id == user.id).order_by(Event.start_at.desc()))).scalars().unique().all()


@router.post("", response_model=EventOut, status_code=201)
async def create_event(payload: EventCreate, user: User = Depends(host_user), db: AsyncSession = Depends(get_db)):
    if (await db.execute(select(Event.id).where(Event.slug == payload.slug))).scalar_one_or_none():
        raise HTTPException(status_code=409, detail="This event URL slug is already in use")
    if payload.end_at <= payload.start_at:
        raise HTTPException(status_code=422, detail="End time must be after start time")
    if not payload.ticket_types:
        raise HTTPException(status_code=422, detail="Add at least one ticket type")
    if not await db.get(Venue, payload.venue_id):
        raise HTTPException(status_code=422, detail="Selected venue is unavailable")
    values = payload.model_dump(exclude={"type_details", "seating_mode", "seat_map_config", "ticket_types", "is_featured"})
    event = Event(**values, organizer_id=user.id)
    db.add(event)
    await db.flush()
    await apply_seat_map_update(db, event, SeatMapUpdate(
        seating_mode=payload.seating_mode,
        seat_map_config=payload.seat_map_config,
    ))
    if payload.type_details:
        db.add(EventTypeDetails(event_id=event.id, **payload.type_details.model_dump()))
    for ticket in payload.ticket_types:
        db.add(TicketType(event_id=event.id, **ticket.model_dump(exclude={"id"})))
    await db.commit()
    created = (await db.execute(select(Event).options(*event_options()).where(Event.id == event.id))).scalar_one()
    return created


@router.patch("/{event_id}", response_model=EventOut)
async def update_event(event_id: str, payload: EventUpdate, user: User = Depends(host_user), db: AsyncSession = Depends(get_db)):
    event = await db.get(Event, event_id, options=[selectinload(Event.type_details)])
    if not event or event.organizer_id != user.id:
        raise HTTPException(status_code=404, detail="Event not found")
    update_seats = bool({"seating_mode", "seat_map_config"} & payload.model_fields_set)
    values = payload.model_dump(exclude_unset=True, exclude={"type_details", "seating_mode", "seat_map_config", "is_featured"})
    for key, value in values.items():
        setattr(event, key, value)
    if update_seats:
        await apply_seat_map_update(db, event, SeatMapUpdate(
            seating_mode=payload.seating_mode or event.seating_mode,
            seat_map_config=payload.seat_map_config if "seat_map_config" in payload.model_fields_set else event.seat_map_config,
        ))
    if "type_details" in payload.model_fields_set and payload.type_details:
        details = event.type_details or EventTypeDetails(event_id=event.id)
        for key, value in payload.type_details.model_dump().items():
            setattr(details, key, value)
        db.add(details)
    await db.commit()
    updated = (await db.execute(select(Event).options(*event_options()).where(Event.id == event.id))).scalar_one()
    return updated


@router.put("/{event_id}/tickets", response_model=EventOut)
async def update_tickets(
    event_id: str,
    payload: list[TicketTypeInput],
    user: User = Depends(host_user),
    db: AsyncSession = Depends(get_db),
):
    event = await db.get(Event, event_id, options=[selectinload(Event.ticket_types)])
    if not event or event.organizer_id != user.id:
        raise HTTPException(status_code=404, detail="Event not found")
    if not payload:
        raise HTTPException(status_code=422, detail="At least one ticket type is required")

    existing = {ticket.id: ticket for ticket in event.ticket_types}
    requested_ids: set[str] = set()
    for item in payload:
        values = item.model_dump(exclude={"id"})
        if item.id and item.id in existing:
            ticket = existing[item.id]
            requested_ids.add(item.id)
            if values["total_seats"] < ticket.seats_booked:
                raise HTTPException(status_code=422, detail=f"{ticket.name} capacity cannot be below tickets already booked")
            for key, value in values.items():
                setattr(ticket, key, value)
        else:
            db.add(TicketType(event_id=event.id, **values))
    for ticket_id, ticket in existing.items():
        if ticket_id not in requested_ids and ticket.seats_booked == 0:
            await db.delete(ticket)
    await db.commit()
    return (await db.execute(select(Event).options(*event_options()).where(Event.id == event.id))).scalar_one()


@router.delete("/{event_id}")
async def cancel_own_event(event_id: str, user: User = Depends(host_user), db: AsyncSession = Depends(get_db)):
    event = await db.get(Event, event_id)
    if not event or event.organizer_id != user.id:
        raise HTTPException(status_code=404, detail="Event not found")
    event.status = EventStatus.cancelled
    await db.commit()
    return {"removed": True, "status": EventStatus.cancelled.value}


@router.patch("/{event_id}/seat-map", response_model=EventOut)
async def update_seat_map(event_id: str, payload: SeatMapUpdate, user: User = Depends(host_user), db: AsyncSession = Depends(get_db)):
    event = await db.get(Event, event_id)
    if not event or event.organizer_id != user.id:
        raise HTTPException(status_code=404, detail="Event not found")
    await apply_seat_map_update(db, event, payload)
    await db.commit()
    return (await db.execute(select(Event).options(*event_options()).where(Event.id == event.id))).scalar_one()
