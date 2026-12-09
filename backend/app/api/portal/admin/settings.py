from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.portal_security import require_portal_role
from app.models import PlatformSetting, Role, User


router = APIRouter(prefix="/api/portal/admin/settings", tags=["portal admin settings"])


class SettingUpdate(BaseModel):
    value: dict
    description: str | None = None


@router.get("")
async def list_settings(_: User = Depends(require_portal_role(Role.super_admin)), db: AsyncSession = Depends(get_db)):
    return (await db.execute(select(PlatformSetting).order_by(PlatformSetting.key))).scalars().all()


@router.put("/{key}")
async def update_setting(key: str, payload: SettingUpdate, user: User = Depends(require_portal_role(Role.super_admin)), db: AsyncSession = Depends(get_db)):
    setting = await db.get(PlatformSetting, key) or PlatformSetting(key=key)
    setting.value = payload.value
    setting.description = payload.description
    setting.updated_by = user.id
    db.add(setting)
    await db.commit()
    return {"updated": True}
