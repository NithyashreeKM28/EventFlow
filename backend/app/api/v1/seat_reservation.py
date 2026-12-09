"""Versioned seat/table reservation API.

The project keeps router implementations in ``app.routers``. This module
exposes the requested v1 router import path without duplicating endpoint logic.
"""

from app.routers.reservations import router as seat_reservation_router


__all__ = ["seat_reservation_router"]
