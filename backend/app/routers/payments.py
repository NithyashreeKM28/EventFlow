from fastapi import APIRouter

router = APIRouter(prefix="/payments", tags=["payments"])


@router.post("/create-order")
async def create_order():
    return {"gateway": "stub", "status": "created", "message": "Configure Razorpay or Stripe keys to enable live payments."}


@router.post("/webhook")
async def verify_webhook():
    return {"received": True}
