from datetime import datetime, timedelta, timezone

from jose import JWTError, jwt

from app.core.config import get_settings
from app.core.security import ALGORITHM


settings = get_settings()
HOLD_MINUTES = 10


def make_hold_token(event_id: str, hold_id: str, seat_ids: list[str] | None = None, table_id: str | None = None) -> str:
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=HOLD_MINUTES)
    return jwt.encode(
        {
            "kind": "seat_hold",
            "event_id": event_id,
            "hold_id": hold_id,
            "seat_ids": seat_ids or [],
            "table_id": table_id,
            "exp": expires_at,
        },
        settings.ticket_secret,
        algorithm=ALGORITHM,
    )


def decode_hold_token(token: str) -> dict:
    try:
        payload = jwt.decode(token, settings.ticket_secret, algorithms=[ALGORITHM])
    except JWTError as exc:
        raise ValueError("Seat hold is invalid or expired") from exc
    if payload.get("kind") != "seat_hold":
        raise ValueError("Invalid seat hold token")
    return payload
