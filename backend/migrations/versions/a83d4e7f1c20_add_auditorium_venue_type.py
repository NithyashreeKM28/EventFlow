"""add auditorium venue type

Revision ID: a83d4e7f1c20
Revises: f2b7c9d1a8e4
Create Date: 2026-06-27 00:00:00.000000
"""
from typing import Sequence, Union

from alembic import op


revision: str = "a83d4e7f1c20"
down_revision: Union[str, None] = "f2b7c9d1a8e4"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    if op.get_bind().dialect.name == "postgresql":
        op.execute("ALTER TYPE venue_type_enum ADD VALUE IF NOT EXISTS 'auditorium'")


def downgrade() -> None:
    # PostgreSQL enum values cannot be removed safely while rows may use them.
    pass
