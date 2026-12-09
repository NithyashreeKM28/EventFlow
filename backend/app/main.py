from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from slowapi import Limiter
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware
from slowapi.util import get_remote_address
from slowapi import _rate_limit_exceeded_handler

from app.api.portal import auth as portal_auth
from app.api.portal.admin import audit as portal_admin_audit
from app.api.portal.admin import dashboard as portal_admin_dashboard
from app.api.portal.admin import events as portal_admin_events
from app.api.portal.admin import flags as portal_admin_flags
from app.api.portal.admin import hosts as portal_admin_hosts
from app.api.portal.admin import notifications as portal_admin_notifications
from app.api.portal.admin import regions as portal_admin_regions
from app.api.portal.admin import revenue as portal_admin_revenue
from app.api.portal.admin import settings as portal_admin_settings
from app.api.portal.admin import super as portal_admin_super
from app.api.portal.admin import users as portal_admin_users
from app.api.portal.host import analytics as portal_host_analytics
from app.api.portal.host import attendees as portal_host_attendees
from app.api.portal.host import checkin as portal_host_checkin
from app.api.portal.host import events as portal_host_events
from app.api.portal.host import payouts as portal_host_payouts
from app.api.v1.seat_reservation import seat_reservation_router
from app.core.config import get_settings
from app.core.database import Base, SessionLocal, engine
from app.middleware.portal_audit import PortalAuditMiddleware
from app.routers import admin, auth, events, host_applications, media, payments, reservations, tickets, users, venues
from app.seed import seed_demo_data
from app.schemas import BookingOut

settings = get_settings()
limiter = Limiter(key_func=get_remote_address)


@asynccontextmanager
async def lifespan(app: FastAPI):
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    async with SessionLocal() as db:
        await seed_demo_data(db)
    yield


app = FastAPI(title=settings.app_name, version="1.0.0", lifespan=lifespan)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
app.add_middleware(SlowAPIMiddleware)
app.add_middleware(PortalAuditMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        settings.frontend_origin,
        settings.admin_portal_url,
        settings.host_portal_url,
        "http://localhost:5173",
        "http://localhost:5174",
        "http://localhost:5175",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(users.router)
app.include_router(events.router)
app.include_router(venues.router)
app.include_router(tickets.router)
app.include_router(payments.router)
app.include_router(admin.router)
app.include_router(media.router)
app.include_router(reservations.router)
app.include_router(host_applications.router)
# Versioned aliases are additive; the original unversioned contracts remain.
app.include_router(events.router, prefix="/api/v1")
app.include_router(seat_reservation_router, prefix="/api/v1")
app.add_api_route("/api/v1/bookings", tickets.book_ticket, methods=["POST"], response_model=BookingOut, status_code=201, tags=["tickets"])
app.include_router(portal_auth.router)
app.include_router(portal_admin_dashboard.router)
app.include_router(portal_admin_super.router)
app.include_router(portal_admin_regions.router)
app.include_router(portal_admin_events.router)
app.include_router(portal_admin_hosts.router)
app.include_router(portal_admin_users.router)
app.include_router(portal_admin_revenue.router)
app.include_router(portal_admin_audit.router)
app.include_router(portal_admin_settings.router)
app.include_router(portal_admin_flags.router)
app.include_router(portal_admin_notifications.router)
app.include_router(portal_host_events.router)
app.include_router(portal_host_attendees.router)
app.include_router(portal_host_checkin.router)
app.include_router(portal_host_analytics.router)
app.include_router(portal_host_payouts.router)


@app.get("/health")
async def health():
    return {"status": "ok", "app": settings.app_name}
