from datetime import timedelta

from jose import jwt

from app.core.config import get_settings
from app.core.security import ALGORITHM
from app.models import Booking


settings = get_settings()


def make_ticket_jwt(booking: Booking, seat_labels: list[str] | None = None, table_id: str | None = None) -> str:
    exp = booking.event.start_at + timedelta(hours=2)
    payload = {
        "booking_id": booking.id,
        "event_id": booking.event_id,
        "user_id": booking.user_id,
        "seat_ids": seat_labels or [],
        "table_id": table_id or booking.reserved_table_id,
        "exp": exp,
    }
    return jwt.encode(payload, settings.ticket_secret, algorithm=ALGORITHM)


def decode_ticket_jwt(token: str) -> dict:
    return jwt.decode(token, settings.ticket_secret, algorithms=[ALGORITHM])


def local_pdf_url(booking_id: str) -> str:
    return f"/tickets/{booking_id}/download"
