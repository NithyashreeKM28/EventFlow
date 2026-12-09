from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.portal_security import require_portal_role
from app.models import Role, User


router = APIRouter(prefix="/api/portal/admin/users", tags=["portal admin users"])
super_user = require_portal_role(Role.super_admin)


@router.get("")
async def list_users(_: User = Depends(super_user), db: AsyncSession = Depends(get_db)):
    return (await db.execute(select(User).order_by(User.created_at.desc()))).scalars().all()


@router.patch("/{user_id}/ban")
async def ban_user(user_id: str, banned: bool, _: User = Depends(super_user), db: AsyncSession = Depends(get_db)):
    user = await db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.banned = banned
    await db.commit()
    return {"updated": True}


@router.patch("/{user_id}/role")
async def change_role(user_id: str, role: Role, _: User = Depends(super_user), db: AsyncSession = Depends(get_db)):
    user = await db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.role = role
    await db.commit()
    return {"updated": True}
