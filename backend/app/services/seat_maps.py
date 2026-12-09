from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Event, EventSeat, ReservationStatus, SeatingMode, VenueTable
from app.schemas import SeatMapUpdate


def _normalized_rows(config: dict | None) -> list[dict]:
    rows = (config or {}).get("rows", [])
    if not isinstance(rows, list):
        raise HTTPException(status_code=422, detail="Seat map rows must be a list")

    normalized: list[dict] = []
    seen: set[str] = set()
    for row in rows:
        if not isinstance(row, dict):
            raise HTTPException(status_code=422, detail="Each seat row must be an object")
        label = str(row.get("label", "")).strip().upper()
        try:
            count = int(row.get("seats", 0))
        except (TypeError, ValueError) as exc:
            raise HTTPException(status_code=422, detail=f"Invalid seat count for row {label or '?'}") from exc
        if not label or len(label) > 8 or count < 1 or count > 500:
            raise HTTPException(status_code=422, detail="Each row needs a 1-8 character label and 1-500 seats")
        if label in seen:
            raise HTTPException(status_code=422, detail=f"Duplicate row label: {label}")
        seen.add(label)
        blocked = {int(number) for number in (row.get("blocked") or []) if str(number).isdigit()}
        normalized.append({
            **row,
            "label": label,
            "seats": count,
            "category": str(row.get("category") or "standard"),
            "blocked": sorted(number for number in blocked if 1 <= number <= count),
        })
    return normalized


async def apply_seat_map_update(
    db: AsyncSession,
    event: Event,
    payload: SeatMapUpdate,
) -> None:
    """Apply a layout without overwriting seats/tables attached to active bookings."""
    event.seating_mode = payload.seating_mode

    if payload.seating_mode == SeatingMode.reserved_seats:
        rows = _normalized_rows(payload.seat_map_config)
        event.seat_map_config = {**(payload.seat_map_config or {}), "rows": rows}
        existing = {
            (seat.row_label.upper(), seat.seat_number): seat
            for seat in (await db.execute(select(EventSeat).where(EventSeat.event_id == event.id))).scalars()
        }
        requested: set[tuple[str, int]] = set()
        for row in rows:
            blocked = set(row["blocked"])
            for number in range(1, row["seats"] + 1):
                key = (row["label"], number)
                requested.add(key)
                desired_status = ReservationStatus.blocked if number in blocked else ReservationStatus.available
                seat = existing.get(key)
                if seat:
                    seat.category = row["category"]
                    if seat.status in {ReservationStatus.available, ReservationStatus.blocked}:
                        seat.status = desired_status
                else:
                    db.add(EventSeat(
                        event_id=event.id,
                        label=f"{row['label']}{number}",
                        row_label=row["label"],
                        seat_number=number,
                        category=row["category"],
                        status=desired_status,
                    ))
        for key, seat in existing.items():
            if key not in requested and seat.status in {ReservationStatus.available, ReservationStatus.blocked}:
                seat.status = ReservationStatus.blocked

    elif payload.seating_mode == SeatingMode.table_reservation:
        event.seat_map_config = payload.seat_map_config
        existing = {
            table.id: table
            for table in (await db.execute(select(VenueTable).where(VenueTable.event_id == event.id))).scalars()
        }
        requested_ids: set[str] = set()
        for table_data in payload.tables:
            values = table_data.model_dump(exclude={"id"})
            if table_data.id and table_data.id in existing:
                requested_ids.add(table_data.id)
                table = existing[table_data.id]
                for key, value in values.items():
                    setattr(table, key, value)
                if table.status == ReservationStatus.blocked:
                    table.status = ReservationStatus.available
            else:
                db.add(VenueTable(event_id=event.id, **values))
        for table_id, table in existing.items():
            if table_id not in requested_ids and table.status == ReservationStatus.available:
                table.status = ReservationStatus.blocked

    else:
        event.seat_map_config = None
        seats = (await db.execute(select(EventSeat).where(EventSeat.event_id == event.id))).scalars()
        tables = (await db.execute(select(VenueTable).where(VenueTable.event_id == event.id))).scalars()
        for item in [*seats, *tables]:
            if item.status == ReservationStatus.available:
                item.status = ReservationStatus.blocked
