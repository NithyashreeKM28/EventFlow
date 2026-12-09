import asyncio
from datetime import datetime, timezone

from celery import Celery
from sqlalchemy import update

from app.core.config import get_settings
from app.core.database import SessionLocal
from app.models import EventSeat, ReservationStatus, VenueTable


settings = get_settings()
celery = Celery("eventspot", broker=settings.redis_url, backend=settings.redis_url)
celery.conf.beat_schedule = {
    "release-expired-holds": {
        "task": "app.tasks.release_expired_holds",
        "schedule": 120,
    }
}


async def _release_expired_holds() -> dict[str, int]:
    now = datetime.now(timezone.utc)
    async with SessionLocal() as db:
        table_result = await db.execute(
            update(VenueTable)
            .where(VenueTable.status == ReservationStatus.held, VenueTable.held_until < now)
            .values(status=ReservationStatus.available, held_until=None, hold_token_id=None)
        )
        seat_result = await db.execute(
            update(EventSeat)
            .where(EventSeat.status == ReservationStatus.held, EventSeat.held_until < now)
            .values(status=ReservationStatus.available, held_until=None, hold_token_id=None)
        )
        await db.commit()
        return {
            "tables_released": table_result.rowcount or 0,
            "seats_released": seat_result.rowcount or 0,
        }


@celery.task(name="app.tasks.release_expired_holds")
def release_expired_holds() -> dict[str, int]:
    return asyncio.run(_release_expired_holds())
