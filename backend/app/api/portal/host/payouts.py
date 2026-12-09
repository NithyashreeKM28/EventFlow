from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.portal_security import require_portal_role
from app.models import Role, User


router = APIRouter(prefix="/api/portal/host/payouts", tags=["portal host payouts"])


class BankUpdate(BaseModel):
    payout_info: dict


@router.get("")
async def payouts(user: User = Depends(require_portal_role(Role.host, Role.organizer))):
    return {"balance": 0, "history": [], "payout_info": user.payout_info}


@router.post("/request")
async def request_payout(_: User = Depends(require_portal_role(Role.host, Role.organizer))):
    return {"queued": True}


@router.put("/bank")
async def update_bank(payload: BankUpdate, user: User = Depends(require_portal_role(Role.host, Role.organizer)), db: AsyncSession = Depends(get_db)):
    user.payout_info = payload.payout_info
    await db.commit()
    return {"updated": True}
