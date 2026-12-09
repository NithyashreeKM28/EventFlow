from fastapi import APIRouter, Depends
from pydantic import BaseModel, EmailStr
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models import HostApplication


router = APIRouter(prefix="/api/v1/host-applications", tags=["host applications"])


class HostApplicationCreate(BaseModel):
    user_id: str | None = None
    full_name: str
    business_name: str | None = None
    email: EmailStr
    city: str
    event_types: list[str] = []


@router.post("", status_code=201)
async def create_host_application(payload: HostApplicationCreate, db: AsyncSession = Depends(get_db)):
    application = HostApplication(**payload.model_dump())
    db.add(application)
    await db.commit()
    await db.refresh(application)
    return application
