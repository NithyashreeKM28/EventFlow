import uuid
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.deps import get_current_user, require_role
from app.models import Event, EventSeat, ReservationStatus, Role, SeatingMode, User, VenueTable
from app.schemas import SeatHoldRequest, SeatHoldResponse, SeatMapUpdate, SeatReleaseRequest, VenueTableResponse
from app.services.reservations import HOLD_MINUTES, decode_hold_token, make_hold_token
from app.services.seat_maps import apply_seat_map_update

router = APIRouter(tags=["seat reservations"])


async def expire_stale_holds(db: AsyncSession, event_id: str) -> None:
    now = datetime.now(timezone.utc)
    seats = (await db.execute(select(EventSeat).where(EventSeat.event_id == event_id, EventSeat.status == ReservationStatus.held))).scalars()
    tables = (await db.execute(select(VenueTable).where(VenueTable.event_id == event_id, VenueTable.status == ReservationStatus.held))).scalars()
    for item in [*seats, *tables]:
        held_until = item.held_until
        if held_until and held_until.tzinfo is None:
            held_until = held_until.replace(tzinfo=timezone.utc)
        if held_until and held_until <= now:
            item.status = ReservationStatus.available
            item.hold_token_id = None
            item.held_until = None


def seat_payload(seat: EventSeat) -> dict:
    return {
        "id": seat.id,
        "label": seat.label,
        "row": seat.row_label,
        "number": seat.seat_number,
        "status": "booked" if seat.status == ReservationStatus.reserved else seat.status.value,
        "category": seat.category,
        "price_premium": float(seat.price_premium),
    }


def table_payload(table: VenueTable) -> dict:
    return {
        "id": table.id,
        "table_number": table.table_number,
        "label": table.label,
        "capacity": table.capacity,
        "category": table.category.value,
        "position_x": float(table.position_x) if table.position_x is not None else None,
        "position_y": float(table.position_y) if table.position_y is not None else None,
        "image_url": table.image_url,
        "min_spend": float(table.min_spend) if table.min_spend is not None else None,
        "status": table.status.value,
        "held_until": table.held_until,
        "event_id": table.event_id,
        "notes": table.notes,
    }


@router.get("/events/{event_id}/seat-map")
async def get_seat_map(event_id: str, db: AsyncSession = Depends(get_db)):
    event = await db.get(Event, event_id)
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    await expire_stale_holds(db, event_id)
    await db.commit()
    seats = (await db.execute(select(EventSeat).where(EventSeat.event_id == event_id).order_by(EventSeat.row_label, EventSeat.seat_number))).scalars().all()
    tables = (await db.execute(select(VenueTable).where(VenueTable.event_id == event_id).order_by(VenueTable.table_number))).scalars().all()
    return {
        "mode": event.seating_mode.value,
        "config": event.seat_map_config,
        "seats": [seat_payload(seat) for seat in seats],
        "tables": [table_payload(table) for table in tables],
        "available_tables": sum(table.status == ReservationStatus.available for table in tables),
    }


@router.post("/events/{event_id}/seats/hold", response_model=SeatHoldResponse)
async def hold_seats(event_id: str, payload: SeatHoldRequest, _: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    event = await db.get(Event, event_id)
    if not event or event.seating_mode == SeatingMode.none:
        raise HTTPException(status_code=400, detail="Reserved seating is not enabled")
    event_end = event.end_at if event.end_at.tzinfo else event.end_at.replace(tzinfo=timezone.utc)
    if event_end < datetime.now(timezone.utc):
        raise HTTPException(status_code=409, detail="This event has already ended")
    await expire_stale_holds(db, event_id)
    hold_id = str(uuid.uuid4())
    held_until = datetime.now(timezone.utc) + timedelta(minutes=HOLD_MINUTES)
    if event.seating_mode == SeatingMode.reserved_seats:
        if not payload.seat_ids:
            raise HTTPException(status_code=422, detail="Select at least one seat")
        seats = (await db.execute(select(EventSeat).where(EventSeat.event_id == event_id, EventSeat.id.in_(payload.seat_ids)).with_for_update())).scalars().all()
        if len(seats) != len(set(payload.seat_ids)) or any(seat.status != ReservationStatus.available for seat in seats):
            await db.rollback()
            raise HTTPException(status_code=409, detail="One or more seats were just taken")
        for seat in seats:
            seat.status, seat.hold_token_id, seat.held_until = ReservationStatus.held, hold_id, held_until
        table_id = None
        held_seats = [seat.id for seat in seats]
        held_table = None
    else:
        if not payload.table_id:
            raise HTTPException(status_code=422, detail="Select a table")
        table = (await db.execute(select(VenueTable).where(VenueTable.id == payload.table_id, VenueTable.event_id == event_id).with_for_update())).scalar_one_or_none()
        if not table or table.status != ReservationStatus.available:
            await db.rollback()
            raise HTTPException(status_code=409, detail="This table was just taken")
        table.status, table.hold_token_id, table.held_until = ReservationStatus.held, hold_id, held_until
        table_id = table.id
        held_seats = None
        held_table = VenueTableResponse.model_validate(table)
    await db.commit()
    return {
        "hold_token": make_hold_token(event_id, hold_id, payload.seat_ids, table_id),
        "expires_at": held_until,
        "held_seats": held_seats,
        "held_table": held_table,
        "hold_seconds": HOLD_MINUTES * 60,
    }


@router.post("/events/{event_id}/seats/release")
async def release_seats(event_id: str, payload: SeatReleaseRequest, db: AsyncSession = Depends(get_db)):
    try:
        hold = decode_hold_token(payload.hold_token)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    if hold["event_id"] != event_id:
        raise HTTPException(status_code=400, detail="Hold does not belong to this event")
    for model in (EventSeat, VenueTable):
        items = (await db.execute(select(model).where(model.event_id == event_id, model.hold_token_id == hold["hold_id"]).with_for_update())).scalars()
        for item in items:
            item.status, item.hold_token_id, item.held_until = ReservationStatus.available, None, None
    await db.commit()
    return {"released": True}


seat_map_admin_roles = require_role("organizer", "host", "admin", "super_admin")


@router.get("/admin/events/{event_id}/seat-map/editor")
async def seat_map_editor(event_id: str, user: User = Depends(seat_map_admin_roles), db: AsyncSession = Depends(get_db)):
    event = await db.get(Event, event_id)
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    if user.role != Role.admin and event.organizer_id != user.id:
        raise HTTPException(status_code=403, detail="Event owner access required")
    return await get_seat_map(event_id, db)


@router.patch("/admin/events/{event_id}/seat-map")
async def update_seat_map(event_id: str, payload: SeatMapUpdate, user: User = Depends(seat_map_admin_roles), db: AsyncSession = Depends(get_db)):
    event = await db.get(Event, event_id)
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    if user.role != Role.admin and event.organizer_id != user.id:
        raise HTTPException(status_code=403, detail="Event owner access required")
    await apply_seat_map_update(db, event, payload)
    await db.commit()
    return await get_seat_map(event_id, db)
