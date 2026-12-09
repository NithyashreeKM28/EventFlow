from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.portal_security import require_portal_role
from app.models import Event, EventStatus, EventTypeDetails, Role, User, Venue
from app.schemas import EventOut, EventUpdate, SeatMapUpdate
from app.services.seat_maps import apply_seat_map_update


router = APIRouter(prefix="/api/portal/admin/events", tags=["portal admin events"])
admin_user = require_portal_role(Role.admin, Role.super_admin)


def scoped_events_query(user: User):
    stmt = select(Event).join(Event.venue).options(selectinload(Event.venue), selectinload(Event.ticket_types), selectinload(Event.access_policy), selectinload(Event.type_details), selectinload(Event.venue_tables))
    if user.role == Role.admin and user.assigned_region:
        stmt = stmt.where(Venue.city.in_(user.assigned_region))
    return stmt


@router.get("", response_model=list[EventOut])
async def list_events(user: User = Depends(admin_user), db: AsyncSession = Depends(get_db)):
    return (await db.execute(scoped_events_query(user).order_by(Event.start_at.desc()))).scalars().unique().all()


@router.patch("/{event_id}/status")
async def update_status(event_id: str, status: EventStatus, user: User = Depends(admin_user), db: AsyncSession = Depends(get_db)):
    event = (await db.execute(scoped_events_query(user).where(Event.id == event_id))).scalar_one_or_none()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    event.status = status
    await db.commit()
    return {"updated": True}


@router.patch("/{event_id}/featured")
async def toggle_featured(event_id: str, featured: bool, user: User = Depends(admin_user), db: AsyncSession = Depends(get_db)):
    event = (await db.execute(scoped_events_query(user).where(Event.id == event_id))).scalar_one_or_none()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    event.is_featured = featured
    await db.commit()
    return {"updated": True}


@router.delete("/{event_id}")
async def remove_event(event_id: str, user: User = Depends(admin_user), db: AsyncSession = Depends(get_db)):
    event = (await db.execute(scoped_events_query(user).where(Event.id == event_id))).scalar_one_or_none()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    # Soft removal preserves booking, payment, and audit history.
    event.status = EventStatus.cancelled
    event.is_featured = False
    await db.commit()
    return {"removed": True, "status": EventStatus.cancelled.value}


@router.patch("/{event_id}", response_model=EventOut)
async def update_event(event_id: str, payload: EventUpdate, user: User = Depends(admin_user), db: AsyncSession = Depends(get_db)):
    event = (await db.execute(scoped_events_query(user).where(Event.id == event_id))).scalar_one_or_none()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    update_seats = bool({"seating_mode", "seat_map_config"} & payload.model_fields_set)
    values = payload.model_dump(exclude_unset=True, exclude={"type_details", "seating_mode", "seat_map_config"})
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
    return (await db.execute(scoped_events_query(user).where(Event.id == event_id))).scalars().unique().one()


@router.patch("/{event_id}/seat-map", response_model=EventOut)
async def update_seat_map(event_id: str, payload: SeatMapUpdate, user: User = Depends(admin_user), db: AsyncSession = Depends(get_db)):
    event = (await db.execute(scoped_events_query(user).where(Event.id == event_id))).scalar_one_or_none()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    await apply_seat_map_update(db, event, payload)
    await db.commit()
    return (await db.execute(scoped_events_query(user).where(Event.id == event_id))).scalars().unique().one()
