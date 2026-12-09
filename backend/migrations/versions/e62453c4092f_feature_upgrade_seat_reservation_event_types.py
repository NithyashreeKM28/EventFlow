"""feature_upgrade_seat_reservation_event_types

Revision ID: e62453c4092f
Revises:
Create Date: 2026-06-25 16:35:12.440350

Additive migration for visual seat/table reservations and type-specific event
metadata. This migration does not modify or drop existing columns.
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


# revision identifiers, used by Alembic.
revision: str = "e62453c4092f"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


NEW_CATEGORY_VALUES = (
    "cafe_night",
    "musical_night",
    "institution_fest",
    "open_mic",
    "rooftop_party",
    "food_festival",
    "art_exhibition",
    "sports_tournament",
)


def _is_postgresql() -> bool:
    return op.get_bind().dialect.name == "postgresql"


def _uuid_type():
    return postgresql.UUID(as_uuid=True) if _is_postgresql() else sa.String(36)


def _jsonb_type():
    return postgresql.JSONB() if _is_postgresql() else sa.JSON()


def _array_text_type():
    return postgresql.ARRAY(sa.Text()) if _is_postgresql() else sa.JSON()


def _timestamp_type():
    return postgresql.TIMESTAMP(timezone=True) if _is_postgresql() else sa.DateTime(timezone=True)


def _uuid_default():
    return sa.text("uuid_generate_v4()") if _is_postgresql() else None


def upgrade() -> None:
    if _is_postgresql():
        # 1. New enum types.
        op.execute("CREATE TYPE seating_mode_enum AS ENUM ('none', 'reserved_seats', 'table_reservation')")
        op.execute("CREATE TYPE table_category_enum AS ENUM ('standard','premium','vip','outdoor','bar')")
        op.execute("CREATE TYPE table_status_enum AS ENUM ('available','held','reserved','blocked')")

        # 5. Add new enum values to existing category_enum.
        for category in NEW_CATEGORY_VALUES:
            op.execute(f"ALTER TYPE category_enum ADD VALUE IF NOT EXISTS '{category}'")

    seating_mode_enum = sa.Enum(
        "none",
        "reserved_seats",
        "table_reservation",
        name="seating_mode_enum",
        create_type=False,
    )
    table_category_enum = sa.Enum(
        "standard",
        "premium",
        "vip",
        "outdoor",
        "bar",
        name="table_category_enum",
        create_type=False,
    )
    table_status_enum = sa.Enum(
        "available",
        "held",
        "reserved",
        "blocked",
        name="table_status_enum",
        create_type=False,
    )

    # 2. Add columns to events with defaults so existing rows remain valid.
    op.add_column(
        "events",
        sa.Column("seating_mode", seating_mode_enum, server_default="none", nullable=False),
    )
    op.add_column("events", sa.Column("seat_map_config", _jsonb_type(), nullable=True))

    # 4. New table: venue_tables.
    op.create_table(
        "venue_tables",
        sa.Column("id", _uuid_type(), primary_key=True, server_default=_uuid_default()),
        sa.Column(
            "event_id",
            _uuid_type(),
            sa.ForeignKey("events.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("table_number", sa.String(20), nullable=False),
        sa.Column("label", sa.String(60)),
        sa.Column("capacity", sa.Integer(), server_default="2", nullable=False),
        sa.Column("category", table_category_enum, server_default="standard"),
        sa.Column("position_x", sa.Numeric(5, 2)),
        sa.Column("position_y", sa.Numeric(5, 2)),
        sa.Column("image_url", sa.Text()),
        sa.Column("min_spend", sa.Numeric(10, 2)),
        sa.Column("status", table_status_enum, server_default="available"),
        sa.Column("hold_token_id", sa.String(36), nullable=True),
        sa.Column("held_until", _timestamp_type()),
        sa.Column("notes", sa.Text()),
        sa.Column("created_at", _timestamp_type(), server_default=sa.text("now()")),
        sa.UniqueConstraint("event_id", "table_number", name="uq_event_table_number"),
    )
    op.create_index("idx_venue_tables_event_id", "venue_tables", ["event_id"])
    op.create_index("idx_venue_tables_hold_token_id", "venue_tables", ["hold_token_id"])
    if _is_postgresql():
        op.create_index(
            "idx_venue_tables_status",
            "venue_tables",
            ["status"],
            postgresql_where=sa.text("status = 'available'"),
        )
    else:
        op.create_index("idx_venue_tables_status", "venue_tables", ["status"])

    # 3. Add columns to bookings. The FK column is added after venue_tables so
    # PostgreSQL can resolve the referenced table.
    op.add_column(
        "bookings",
        sa.Column(
            "reserved_table_id",
            _uuid_type(),
            sa.ForeignKey("venue_tables.id", ondelete="SET NULL"),
            nullable=True,
        ),
    )
    op.add_column("bookings", sa.Column("seat_preferences", _jsonb_type(), nullable=True))

    # Additive table required by the visual reserved-seat mode.
    op.create_table(
        "event_seats",
        sa.Column("id", _uuid_type(), primary_key=True, server_default=_uuid_default()),
        sa.Column(
            "event_id",
            _uuid_type(),
            sa.ForeignKey("events.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("label", sa.String(20), nullable=False),
        sa.Column("row_label", sa.String(8), nullable=False),
        sa.Column("seat_number", sa.Integer(), nullable=False),
        sa.Column("category", sa.String(40), server_default="standard", nullable=False),
        sa.Column("price_premium", sa.Numeric(10, 2), server_default="0", nullable=False),
        sa.Column("status", table_status_enum, server_default="available", nullable=False),
        sa.Column("hold_token_id", sa.String(36), nullable=True),
        sa.Column("held_until", _timestamp_type(), nullable=True),
        sa.Column("booking_id", _uuid_type(), sa.ForeignKey("bookings.id"), nullable=True),
        sa.UniqueConstraint("event_id", "label", name="uq_event_seat_label"),
    )
    op.create_index("idx_event_seats_event_id", "event_seats", ["event_id"])
    op.create_index("idx_event_seats_hold_token_id", "event_seats", ["hold_token_id"])

    # 6. New table: event_type_details.
    op.create_table(
        "event_type_details",
        sa.Column("id", _uuid_type(), primary_key=True, server_default=_uuid_default()),
        sa.Column(
            "event_id",
            _uuid_type(),
            sa.ForeignKey("events.id", ondelete="CASCADE"),
            nullable=False,
            unique=True,
        ),
        sa.Column("cafe_dress_code", sa.String(120)),
        sa.Column("cafe_min_age", sa.Integer()),
        sa.Column("cafe_cuisine_tags", _array_text_type()),
        sa.Column("cafe_seating_note", sa.Text()),
        sa.Column("music_genre_tags", _array_text_type()),
        sa.Column("music_artists", _jsonb_type()),
        sa.Column("music_setlist", _array_text_type()),
        sa.Column("music_has_bar", sa.Boolean(), server_default="false"),
        sa.Column("music_standing_zones", _jsonb_type()),
        sa.Column("fest_name", sa.String(200)),
        sa.Column("fest_college_name", sa.String(200)),
        sa.Column("fest_is_multi_day", sa.Boolean(), server_default="false"),
        sa.Column("fest_schedule", _jsonb_type()),
        sa.Column("fest_stall_map_url", sa.Text()),
        sa.Column("fest_competitions", _jsonb_type()),
        sa.Column("fest_college_only", sa.Boolean(), server_default="false"),
        sa.Column("openmic_genre", sa.String(80)),
        sa.Column("openmic_slot_duration_min", sa.Integer()),
        sa.Column("openmic_max_performers", sa.Integer()),
        sa.Column("openmic_registration_link", sa.Text()),
        sa.Column("rooftop_view_description", sa.Text()),
        sa.Column("rooftop_weather_contingency", sa.Text()),
        sa.Column("rooftop_dress_code", sa.String(120)),
        sa.Column("foodfest_cuisine_types", _array_text_type()),
        sa.Column("foodfest_stall_count", sa.Integer()),
        sa.Column("foodfest_is_cashless", sa.Boolean(), server_default="false"),
        sa.Column("foodfest_token_info", sa.Text()),
        sa.Column("art_artist_names", _array_text_type()),
        sa.Column("art_medium_types", _array_text_type()),
        sa.Column("art_is_interactive", sa.Boolean(), server_default="false"),
        sa.Column("art_guided_tour_times", _array_text_type()),
        sa.Column("art_for_sale", sa.Boolean(), server_default="false"),
        sa.Column("sport_type", sa.String(80)),
        sa.Column("sport_format", sa.String(80)),
        sa.Column("sport_prize_pool", sa.Numeric(12, 2)),
        sa.Column("sport_registration_deadline", _timestamp_type()),
        sa.Column("sport_team_size", sa.Integer()),
        sa.Column("sport_live_stream_url", sa.Text()),
        sa.Column("created_at", _timestamp_type(), server_default=sa.text("now()")),
        sa.Column("updated_at", _timestamp_type(), server_default=sa.text("now()")),
    )
    op.create_index("idx_event_type_details_event_id", "event_type_details", ["event_id"])


def downgrade() -> None:
    op.drop_index("idx_event_type_details_event_id", table_name="event_type_details")
    op.drop_table("event_type_details")
    op.drop_index("idx_event_seats_hold_token_id", table_name="event_seats")
    op.drop_index("idx_event_seats_event_id", table_name="event_seats")
    op.drop_table("event_seats")
    op.drop_column("bookings", "seat_preferences")
    op.drop_column("bookings", "reserved_table_id")
    op.drop_index("idx_venue_tables_status", table_name="venue_tables")
    op.drop_index("idx_venue_tables_hold_token_id", table_name="venue_tables")
    op.drop_index("idx_venue_tables_event_id", table_name="venue_tables")
    op.drop_table("venue_tables")
    op.drop_column("events", "seat_map_config")
    op.drop_column("events", "seating_mode")

    if _is_postgresql():
        op.execute("DROP TYPE IF EXISTS table_status_enum")
        op.execute("DROP TYPE IF EXISTS table_category_enum")
        op.execute("DROP TYPE IF EXISTS seating_mode_enum")
        # PostgreSQL cannot remove individual values from an existing enum such
        # as category_enum without recreating the enum and dependent columns, so
        # the new event category values are intentionally retained on downgrade.
