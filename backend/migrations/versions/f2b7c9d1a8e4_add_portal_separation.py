"""add_portal_separation

Revision ID: f2b7c9d1a8e4
Revises: e62453c4092f
Create Date: 2026-06-26 00:00:00.000000

Additive migration for separated admin and host portals.
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = "f2b7c9d1a8e4"
down_revision: Union[str, None] = "e62453c4092f"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _is_postgresql() -> bool:
    return op.get_bind().dialect.name == "postgresql"


def _uuid_type():
    return postgresql.UUID(as_uuid=True) if _is_postgresql() else sa.String(36)


def _json_type():
    return postgresql.JSONB() if _is_postgresql() else sa.JSON()


def _timestamp_type():
    return postgresql.TIMESTAMP(timezone=True) if _is_postgresql() else sa.DateTime(timezone=True)


def _uuid_default():
    return sa.text("uuid_generate_v4()") if _is_postgresql() else None


def _now_default():
    return sa.text("now()") if _is_postgresql() else sa.text("CURRENT_TIMESTAMP")


def _has_table(name: str) -> bool:
    return sa.inspect(op.get_bind()).has_table(name)


def _has_column(table: str, column: str) -> bool:
    if not _has_table(table):
        return False
    return any(col["name"] == column for col in sa.inspect(op.get_bind()).get_columns(table))


def _has_index(table: str, index: str) -> bool:
    if not _has_table(table):
        return False
    return any(idx["name"] == index for idx in sa.inspect(op.get_bind()).get_indexes(table))


def _add_column_if_missing(table: str, column: sa.Column) -> None:
    if not _has_column(table, column.name):
        op.add_column(table, column)


def _create_index_if_missing(index: str, table: str, columns: list[str]) -> None:
    if not _has_index(table, index):
        op.create_index(index, table, columns)


def upgrade() -> None:
    if _is_postgresql():
        op.execute("ALTER TYPE role_enum ADD VALUE IF NOT EXISTS 'host'")
        op.execute("ALTER TYPE role_enum ADD VALUE IF NOT EXISTS 'super_admin'")
        op.execute("CREATE TYPE host_status_enum AS ENUM ('pending','approved','suspended')")
        op.execute("CREATE TYPE host_application_status_enum AS ENUM ('pending','approved','rejected')")

    host_status_enum = sa.Enum("pending", "approved", "suspended", name="host_status_enum", create_type=False)
    host_application_status_enum = sa.Enum("pending", "approved", "rejected", name="host_application_status_enum", create_type=False)

    _add_column_if_missing("users", sa.Column("assigned_region", _json_type(), nullable=True))
    _add_column_if_missing("users", sa.Column("host_status", host_status_enum, nullable=True))
    _add_column_if_missing("users", sa.Column("host_profile", _json_type(), nullable=True))
    _add_column_if_missing("users", sa.Column("payout_info", _json_type(), nullable=True))
    _add_column_if_missing("users", sa.Column("onboarding_complete", sa.Boolean(), server_default="false", nullable=False))

    if not _has_table("portal_sessions"):
        op.create_table(
            "portal_sessions",
            sa.Column("id", _uuid_type(), primary_key=True, server_default=_uuid_default()),
            sa.Column("user_id", _uuid_type(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
            sa.Column("scope", sa.String(20), nullable=False),
            sa.Column("refresh_token_hash", sa.String(255), nullable=False),
            sa.Column("is_revoked", sa.Boolean(), server_default="false", nullable=False),
            sa.Column("device_info", sa.Text(), nullable=True),
            sa.Column("expires_at", _timestamp_type(), nullable=False),
            sa.Column("created_at", _timestamp_type(), server_default=_now_default(), nullable=False),
        )
    _create_index_if_missing("idx_portal_sessions_user_id", "portal_sessions", ["user_id"])
    _create_index_if_missing("idx_portal_sessions_scope", "portal_sessions", ["scope"])
    _create_index_if_missing("idx_portal_sessions_refresh_hash", "portal_sessions", ["refresh_token_hash"])

    if not _has_table("portal_login_attempts"):
        op.create_table(
            "portal_login_attempts",
            sa.Column("id", _uuid_type(), primary_key=True, server_default=_uuid_default()),
            sa.Column("email", sa.String(255), nullable=False),
            sa.Column("portal_scope", sa.String(20), nullable=False),
            sa.Column("ip", sa.String(80), nullable=True),
            sa.Column("success", sa.Boolean(), server_default="false", nullable=False),
            sa.Column("attempted_at", _timestamp_type(), server_default=_now_default(), nullable=False),
        )
    _create_index_if_missing("idx_portal_login_attempts_email", "portal_login_attempts", ["email"])
    _create_index_if_missing("idx_portal_login_attempts_scope", "portal_login_attempts", ["portal_scope"])

    if not _has_table("portal_audit_logs"):
        op.create_table(
            "portal_audit_logs",
            sa.Column("id", _uuid_type(), primary_key=True, server_default=_uuid_default()),
            sa.Column("actor_id", _uuid_type(), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
            sa.Column("actor_email", sa.String(255), nullable=True),
            sa.Column("actor_role", sa.String(40), nullable=True),
            sa.Column("action", sa.String(120), nullable=False),
            sa.Column("target_type", sa.String(80), nullable=True),
            sa.Column("target_id", sa.String(80), nullable=True),
            sa.Column("changes", _json_type(), nullable=True),
            sa.Column("ip", sa.String(80), nullable=True),
            sa.Column("created_at", _timestamp_type(), server_default=_now_default(), nullable=False),
        )
    _create_index_if_missing("idx_portal_audit_actor_id", "portal_audit_logs", ["actor_id"])
    _create_index_if_missing("idx_portal_audit_action", "portal_audit_logs", ["action"])
    _create_index_if_missing("idx_portal_audit_created_at", "portal_audit_logs", ["created_at"])

    if not _has_table("platform_settings"):
        op.create_table(
            "platform_settings",
            sa.Column("key", sa.String(120), primary_key=True),
            sa.Column("value", _json_type(), nullable=False),
            sa.Column("description", sa.Text(), nullable=True),
            sa.Column("updated_by", _uuid_type(), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
            sa.Column("updated_at", _timestamp_type(), server_default=_now_default(), nullable=False),
        )

    if not _has_table("host_applications"):
        op.create_table(
            "host_applications",
            sa.Column("id", _uuid_type(), primary_key=True, server_default=_uuid_default()),
            sa.Column("user_id", _uuid_type(), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
            sa.Column("full_name", sa.String(160), nullable=False),
            sa.Column("business_name", sa.String(180), nullable=True),
            sa.Column("email", sa.String(255), nullable=False),
            sa.Column("city", sa.String(100), nullable=False),
            sa.Column("event_types", _json_type(), nullable=True),
            sa.Column("status", host_application_status_enum, server_default="pending", nullable=False),
            sa.Column("reviewed_by", _uuid_type(), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
            sa.Column("created_at", _timestamp_type(), server_default=_now_default(), nullable=False),
            sa.Column("reviewed_at", _timestamp_type(), nullable=True),
        )
    _create_index_if_missing("idx_host_applications_user_id", "host_applications", ["user_id"])
    _create_index_if_missing("idx_host_applications_email", "host_applications", ["email"])
    _create_index_if_missing("idx_host_applications_city", "host_applications", ["city"])
    _create_index_if_missing("idx_host_applications_status", "host_applications", ["status"])

    settings_rows = [
        ("commission_rates", '{"default": 0.08}', "Default platform commission rates"),
        ("max_ticket_price", '{"amount": 250000, "currency": "INR"}', "Maximum allowed ticket price"),
        ("maintenance_mode", '{"enabled": false}', "Global maintenance mode"),
        ("feature_flags", '{"seat_reservations": true, "portal_split": true}', "Platform feature flags"),
        ("supported_cities", '{"cities": ["Bengaluru", "Mumbai", "Delhi", "Hyderabad", "Chennai"]}', "Supported city list"),
        ("min_payout_amount", '{"amount": 1000, "currency": "INR"}', "Minimum payout amount"),
    ]
    for key, value, description in settings_rows:
        if _is_postgresql():
            op.execute(
                sa.text("INSERT INTO platform_settings (key, value, description) VALUES (:key, CAST(:value AS JSONB), :description) ON CONFLICT (key) DO NOTHING")
                .bindparams(key=key, value=value, description=description)
            )
        else:
            op.execute(
                sa.text("INSERT OR IGNORE INTO platform_settings (key, value, description) VALUES (:key, :value, :description)")
                .bindparams(key=key, value=value, description=description)
            )


def downgrade() -> None:
    op.drop_index("idx_host_applications_status", table_name="host_applications")
    op.drop_index("idx_host_applications_city", table_name="host_applications")
    op.drop_index("idx_host_applications_email", table_name="host_applications")
    op.drop_index("idx_host_applications_user_id", table_name="host_applications")
    op.drop_table("host_applications")
    op.drop_table("platform_settings")
    op.drop_index("idx_portal_audit_created_at", table_name="portal_audit_logs")
    op.drop_index("idx_portal_audit_action", table_name="portal_audit_logs")
    op.drop_index("idx_portal_audit_actor_id", table_name="portal_audit_logs")
    op.drop_table("portal_audit_logs")
    op.drop_index("idx_portal_login_attempts_scope", table_name="portal_login_attempts")
    op.drop_index("idx_portal_login_attempts_email", table_name="portal_login_attempts")
    op.drop_table("portal_login_attempts")
    op.drop_index("idx_portal_sessions_refresh_hash", table_name="portal_sessions")
    op.drop_index("idx_portal_sessions_scope", table_name="portal_sessions")
    op.drop_index("idx_portal_sessions_user_id", table_name="portal_sessions")
    op.drop_table("portal_sessions")
    op.drop_column("users", "onboarding_complete")
    op.drop_column("users", "payout_info")
    op.drop_column("users", "host_profile")
    op.drop_column("users", "host_status")
    op.drop_column("users", "assigned_region")
    if _is_postgresql():
        op.execute("DROP TYPE IF EXISTS host_application_status_enum")
        op.execute("DROP TYPE IF EXISTS host_status_enum")
        # Values added to role_enum are intentionally retained; PostgreSQL does
        # not support removing enum values without recreating dependent columns.
