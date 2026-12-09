from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models import Venue
from app.schemas import VenueOut

router = APIRouter(prefix="/venues", tags=["venues"])


@router.get("", response_model=list[VenueOut])
async def list_venues(city: str | None = None, db: AsyncSession = Depends(get_db)):
    stmt = select(Venue).order_by(Venue.city, Venue.name)
    if city:
        stmt = stmt.where(Venue.city == city)
    return (await db.execute(stmt)).scalars().all()
