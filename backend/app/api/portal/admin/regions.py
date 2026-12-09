from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.portal_security import require_portal_role
from app.models import Role, User


router = APIRouter(prefix="/api/portal/admin/regions", tags=["portal admin regions"])
super_user = require_portal_role(Role.super_admin)


class RegionAssignment(BaseModel):
    admin_id: str
    cities: list[str]


@router.get("")
async def list_regions(_: User = Depends(super_user)):
    return {"regions": ["Bengaluru", "Mumbai", "Delhi", "Hyderabad", "Chennai"]}


@router.post("/assign")
async def assign_region(payload: RegionAssignment, _: User = Depends(super_user), db: AsyncSession = Depends(get_db)):
    admin = await db.get(User, payload.admin_id)
    if not admin:
        raise HTTPException(status_code=404, detail="Admin not found")
    admin.assigned_region = payload.cities
    await db.commit()
    return {"updated": True}
