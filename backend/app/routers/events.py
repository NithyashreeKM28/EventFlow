from datetime import date, datetime, time, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.deps import get_current_user
from app.models import Category, Event, EventStatus, EventTypeDetails, Role, TicketType, User, Venue, VenueType
from app.schemas import EventCreate, EventOut, EventUpdate, SeatMapUpdate
from app.services.seat_maps import apply_seat_map_update

router = APIRouter(prefix="/events", tags=["events"])


def event_options():
    return [
        selectinload(Event.venue),
        selectinload(Event.ticket_types),
        selectinload(Event.access_policy),
        selectinload(Event.type_details),
        selectinload(Event.venue_tables),
    ]


EVENT_TYPES = {
    "cafe_night": ("Cafe night", "Coffee", "#A16207", "table_reservation", "Intimate cafe evenings, tastings and social gatherings."),
    "musical_night": ("Musical night", "Music2", "#7C3AED", "reserved_seats", "Live artists, DJs and curated musical performances."),
    "institution_fest": ("Institution fest", "School", "#2563EB", "none", "College and institution festivals with schedules and competitions."),
    "open_mic": ("Open mic", "Mic2", "#DB2777", "reserved_seats", "Community performance nights with performer registration."),
    "rooftop_party": ("Rooftop party", "Building2", "#EA580C", "table_reservation", "Skyline parties with dress codes and weather plans."),
    "food_festival": ("Food festival", "Utensils", "#16A34A", "none", "Multi-stall culinary experiences and tasting events."),
    "art_exhibition": ("Art exhibition", "Palette", "#0891B2", "none", "Gallery experiences, guided tours and art sales."),
    "sports_tournament": ("Sports tournament", "Trophy", "#DC2626", "reserved_seats", "Competitive sporting events, teams and live streams."),
}


@router.get("", response_model=list[EventOut])
async def list_events(
    city: str | None = None,
    category: Category | None = None,
    q: str | None = None,
    featured: bool | None = None,
    date_from: date | None = None,
    date_to: date | None = None,
    min_price: float | None = Query(default=None, ge=0),
    max_price: float | None = Query(default=None, ge=0),
    venue_type: VenueType | None = None,
    sort: str = Query("date", pattern="^(date|price|relevance)$"),
    db: AsyncSession = Depends(get_db),
):
    # Keep ongoing events visible, but never return events that have already ended.
    stmt = (
        select(Event)
        .join(Event.venue)
        .options(*event_options())
        .where(
            Event.status == EventStatus.published,
            Event.end_at >= datetime.now(timezone.utc),
        )
    )
    if city:
        stmt = stmt.where(func.lower(Venue.city) == city.lower())
    if category:
        stmt = stmt.where(Event.category == category)
    if venue_type:
        stmt = stmt.where(Venue.type == venue_type)
    if featured is not None:
        stmt = stmt.where(Event.is_featured == featured)
    if date_from:
        stmt = stmt.where(Event.start_at >= datetime.combine(date_from, time.min, tzinfo=timezone.utc))
    if date_to:
        stmt = stmt.where(Event.start_at <= datetime.combine(date_to, time.max, tzinfo=timezone.utc))
    if q:
        pattern = f"%{q.lower()}%"
        stmt = stmt.where(
            func.lower(Event.title).like(pattern)
            | func.lower(Event.description).like(pattern)
            | func.lower(Venue.name).like(pattern)
            | func.lower(Venue.city).like(pattern)
        )
    if sort == "date":
        stmt = stmt.order_by(Event.start_at.asc())
    elif sort == "relevance":
        stmt = stmt.order_by(Event.is_featured.desc(), Event.start_at.asc())
    events = (await db.execute(stmt)).scalars().unique().all()
    if min_price is not None or max_price is not None:
        low = min_price if min_price is not None else 0
        high = max_price if max_price is not None else float("inf")
        events = [
            event for event in events
            if any(low <= float(ticket.price) <= high for ticket in event.ticket_types)
        ]
    if sort == "price":
        return sorted(events, key=lambda e: min([float(t.price) for t in e.ticket_types] or [0]))
    return events


@router.get("/search")
async def search_events(q: str = "", db: AsyncSession = Depends(get_db)):
    stmt = (
        select(Event)
        .join(Event.venue)
        .where(
            Event.status == EventStatus.published,
            Event.end_at >= datetime.now(timezone.utc),
        )
        .limit(8)
    )
    if q:
        pattern = f"%{q.lower()}%"
        stmt = stmt.where(func.lower(Event.title).like(pattern) | func.lower(Venue.name).like(pattern) | func.lower(Venue.city).like(pattern))
    rows = (await db.execute(stmt.options(selectinload(Event.venue)))).scalars().all()
    return [{"label": e.title, "type": "event", "slug": e.slug, "city": e.venue.city} for e in rows]


@router.get("/types")
async def event_types():
    return [
        {"value": category.value, "label": EVENT_TYPES.get(category.value, (category.value.replace("_", " ").title(), "Calendar", "#534AB7", "none", "Discover events in this category."))[0],
         "icon_name": EVENT_TYPES.get(category.value, ("", "Calendar", "#534AB7", "none", ""))[1],
         "color_hex": EVENT_TYPES.get(category.value, ("", "Calendar", "#534AB7", "none", ""))[2],
         "seating_default": EVENT_TYPES.get(category.value, ("", "Calendar", "#534AB7", "none", ""))[3],
         "description": EVENT_TYPES.get(category.value, ("", "Calendar", "#534AB7", "none", "Discover events in this category."))[4]}
        for category in Category
    ]


@router.get("/{slug}", response_model=EventOut)
async def event_detail(slug: str, db: AsyncSession = Depends(get_db)):
    event = (await db.execute(select(Event).options(*event_options()).where(Event.slug == slug))).scalar_one_or_none()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    return event


@router.post("", response_model=EventOut, status_code=201)
async def create_event(payload: EventCreate, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    if user.role not in {Role.organizer, Role.admin}:
        raise HTTPException(status_code=403, detail="Organizer role required")
    excluded = {"type_details", "seating_mode", "seat_map_config", "ticket_types"}
    if user.role != Role.admin:
        excluded.add("is_featured")
    values = payload.model_dump(exclude=excluded)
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
    return await event_detail(event.slug, db)


@router.patch("/{event_id}", response_model=EventOut)
async def update_event(event_id: str, payload: EventUpdate, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    event = await db.get(Event, event_id, options=[selectinload(Event.type_details)])
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    if user.role != Role.admin and event.organizer_id != user.id:
        raise HTTPException(status_code=403, detail="Event owner access required")
    update_seats = bool({"seating_mode", "seat_map_config"} & payload.model_fields_set)
    excluded = {"type_details", "seating_mode", "seat_map_config"}
    if user.role != Role.admin:
        excluded.add("is_featured")
    values = payload.model_dump(exclude_unset=True, exclude=excluded)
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
    return await event_detail(event.slug, db)
