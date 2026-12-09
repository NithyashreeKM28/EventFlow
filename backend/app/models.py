import enum
import uuid
from datetime import datetime, timezone

from sqlalchemy import JSON, Boolean, DateTime, Enum, ForeignKey, Integer, Numeric, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


def uuid_str() -> str:
    return str(uuid.uuid4())


def now_utc() -> datetime:
    return datetime.now(timezone.utc)


class Role(str, enum.Enum):
    user = "user"
    organizer = "organizer"
    host = "host"
    admin = "admin"
    super_admin = "super_admin"


class HostStatus(str, enum.Enum):
    pending = "pending"
    approved = "approved"
    suspended = "suspended"


class HostApplicationStatus(str, enum.Enum):
    pending = "pending"
    approved = "approved"
    rejected = "rejected"


class VenueType(str, enum.Enum):
    cafe = "cafe"
    college = "college"
    hotel = "hotel"
    auditorium = "auditorium"
    stadium = "stadium"
    outdoor = "outdoor"
    other = "other"


class Category(str, enum.Enum):
    music = "music"
    tech = "tech"
    food = "food"
    art = "art"
    comedy = "comedy"
    sports = "sports"
    college = "college"
    networking = "networking"
    other = "other"
    cafe_night = "cafe_night"
    musical_night = "musical_night"
    institution_fest = "institution_fest"
    open_mic = "open_mic"
    rooftop_party = "rooftop_party"
    food_festival = "food_festival"
    art_exhibition = "art_exhibition"
    sports_tournament = "sports_tournament"


class SeatingMode(str, enum.Enum):
    none = "none"
    reserved_seats = "reserved_seats"
    table_reservation = "table_reservation"


class ReservationStatus(str, enum.Enum):
    available = "available"
    held = "held"
    reserved = "reserved"
    blocked = "blocked"


class TableCategory(str, enum.Enum):
    standard = "standard"
    premium = "premium"
    vip = "vip"
    outdoor = "outdoor"
    bar = "bar"


class EventStatus(str, enum.Enum):
    draft = "draft"
    published = "published"
    cancelled = "cancelled"
    completed = "completed"


class PolicyType(str, enum.Enum):
    public = "public"
    college_only = "college_only"
    domain_whitelist = "domain_whitelist"
    invite_only = "invite_only"
    age_restricted = "age_restricted"


class BookingStatus(str, enum.Enum):
    pending = "pending"
    confirmed = "confirmed"
    cancelled = "cancelled"
    used = "used"


class PaymentStatus(str, enum.Enum):
    pending = "pending"
    success = "success"
    failed = "failed"
    refunded = "refunded"


class Gateway(str, enum.Enum):
    razorpay = "razorpay"
    stripe = "stripe"
    free = "free"


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_str)
    name: Mapped[str] = mapped_column(String(160))
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    phone: Mapped[str | None] = mapped_column(String(40), nullable=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    college_id: Mapped[str | None] = mapped_column(String(80), nullable=True)
    college_name: Mapped[str | None] = mapped_column(String(160), nullable=True)
    college_email_domain: Mapped[str | None] = mapped_column(String(120), nullable=True)
    role: Mapped[Role] = mapped_column(Enum(Role, name="role_enum"), default=Role.user)
    verified: Mapped[bool] = mapped_column(Boolean, default=False)
    banned: Mapped[bool] = mapped_column(Boolean, default=False)
    assigned_region: Mapped[list | None] = mapped_column(JSON, nullable=True)
    host_status: Mapped[HostStatus | None] = mapped_column(Enum(HostStatus, name="host_status_enum"), nullable=True)
    host_profile: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    payout_info: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    onboarding_complete: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now_utc)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now_utc, onupdate=now_utc)

    bookings: Mapped[list["Booking"]] = relationship(back_populates="user")


class Venue(Base):
    __tablename__ = "venues"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_str)
    name: Mapped[str] = mapped_column(String(180))
    type: Mapped[VenueType] = mapped_column(Enum(VenueType, name="venue_type_enum"), default=VenueType.other)
    address: Mapped[str] = mapped_column(Text)
    city: Mapped[str] = mapped_column(String(100), index=True)
    state: Mapped[str] = mapped_column(String(100), default="")
    country: Mapped[str] = mapped_column(String(100), default="India")
    lat: Mapped[float] = mapped_column(Numeric(10, 7))
    lng: Mapped[float] = mapped_column(Numeric(10, 7))
    google_place_id: Mapped[str | None] = mapped_column(String(160), nullable=True)
    image_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    capacity: Mapped[int] = mapped_column(Integer, default=0)
    organizer_id: Mapped[str | None] = mapped_column(ForeignKey("users.id"), nullable=True)

    events: Mapped[list["Event"]] = relationship(back_populates="venue")


class Event(Base):
    __tablename__ = "events"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_str)
    title: Mapped[str] = mapped_column(String(220))
    slug: Mapped[str] = mapped_column(String(260), unique=True, index=True)
    description: Mapped[str] = mapped_column(Text)
    venue_id: Mapped[str] = mapped_column(ForeignKey("venues.id"))
    organizer_id: Mapped[str | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    category: Mapped[Category] = mapped_column(Enum(Category, name="category_enum"), index=True)
    start_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    end_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    banner_image_url: Mapped[str] = mapped_column(Text)
    status: Mapped[EventStatus] = mapped_column(Enum(EventStatus, name="event_status_enum"), default=EventStatus.published, index=True)
    is_featured: Mapped[bool] = mapped_column(Boolean, default=False)
    seating_mode: Mapped[SeatingMode] = mapped_column(Enum(SeatingMode, name="seating_mode_enum"), default=SeatingMode.none)
    seat_map_config: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now_utc)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now_utc, onupdate=now_utc)

    venue: Mapped["Venue"] = relationship(back_populates="events")
    access_policy: Mapped["AccessPolicy"] = relationship(back_populates="event", uselist=False)
    ticket_types: Mapped[list["TicketType"]] = relationship(back_populates="event")
    type_details: Mapped["EventTypeDetails | None"] = relationship(back_populates="event", uselist=False, cascade="all, delete-orphan")
    seats: Mapped[list["EventSeat"]] = relationship(back_populates="event", cascade="all, delete-orphan")
    venue_tables: Mapped[list["VenueTable"]] = relationship(back_populates="event", cascade="all, delete-orphan")

    @property
    def tables_available(self) -> int:
        return sum(table.status == ReservationStatus.available for table in self.venue_tables)

    @property
    def tables(self) -> list["VenueTable"]:
        return self.venue_tables

    @property
    def seats_available(self) -> int:
        return sum(max(0, ticket.total_seats - ticket.seats_booked) for ticket in self.ticket_types)

    @property
    def type_details_summary(self) -> dict:
        details = self.type_details
        if not details:
            return {}
        if self.category == Category.musical_night:
            return {"artists": [artist.get("name") for artist in (details.music_artists or []) if artist.get("name")]}
        if self.category == Category.institution_fest:
            schedule = details.fest_schedule or []
            return {"fest_name": details.fest_name, "days": len(schedule) or (1 if details.fest_name else 0)}
        if self.category == Category.food_festival:
            return {"stall_count": details.foodfest_stall_count, "is_cashless": details.foodfest_is_cashless}
        if self.category == Category.sports_tournament:
            return {"prize_pool": float(details.sport_prize_pool) if details.sport_prize_pool is not None else None, "sport_type": details.sport_type}
        if self.category == Category.cafe_night:
            return {"dress_code": details.cafe_dress_code}
        return {}


class AccessPolicy(Base):
    __tablename__ = "access_policies"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_str)
    event_id: Mapped[str] = mapped_column(ForeignKey("events.id"), unique=True)
    policy_type: Mapped[PolicyType] = mapped_column(Enum(PolicyType, name="policy_type_enum"), default=PolicyType.public)
    allowed_college_names: Mapped[str] = mapped_column(Text, default="")
    allowed_email_domains: Mapped[str] = mapped_column(Text, default="")
    min_age: Mapped[int | None] = mapped_column(Integer, nullable=True)
    require_college_id: Mapped[bool] = mapped_column(Boolean, default=False)
    notes: Mapped[str] = mapped_column(Text, default="")

    event: Mapped["Event"] = relationship(back_populates="access_policy")


class TicketType(Base):
    __tablename__ = "ticket_types"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_str)
    event_id: Mapped[str] = mapped_column(ForeignKey("events.id"), index=True)
    name: Mapped[str] = mapped_column(String(120))
    price: Mapped[float] = mapped_column(Numeric(10, 2), default=0)
    total_seats: Mapped[int] = mapped_column(Integer)
    seats_booked: Mapped[int] = mapped_column(Integer, default=0)
    max_per_user: Mapped[int] = mapped_column(Integer, default=6)
    sale_start: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    sale_end: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    perks: Mapped[str] = mapped_column(Text, default="")

    event: Mapped["Event"] = relationship(back_populates="ticket_types")


class Booking(Base):
    __tablename__ = "bookings"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_str)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), index=True)
    event_id: Mapped[str] = mapped_column(ForeignKey("events.id"))
    ticket_type_id: Mapped[str] = mapped_column(ForeignKey("ticket_types.id"))
    quantity: Mapped[int] = mapped_column(Integer)
    total_price: Mapped[float] = mapped_column(Numeric(10, 2))
    status: Mapped[BookingStatus] = mapped_column(Enum(BookingStatus, name="booking_status_enum"), default=BookingStatus.pending, index=True)
    qr_token: Mapped[str | None] = mapped_column(Text, nullable=True)
    pdf_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    reserved_table_id: Mapped[str | None] = mapped_column(ForeignKey("venue_tables.id"), nullable=True)
    seat_preferences: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    booked_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now_utc)

    user: Mapped["User"] = relationship(back_populates="bookings")
    event: Mapped["Event"] = relationship()
    ticket_type: Mapped["TicketType"] = relationship()
    reserved_table: Mapped["VenueTable | None"] = relationship(back_populates="booking")
    reserved_seats: Mapped[list["EventSeat"]] = relationship(back_populates="booking")


class Payment(Base):
    __tablename__ = "payments"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_str)
    booking_id: Mapped[str] = mapped_column(ForeignKey("bookings.id"), index=True)
    gateway: Mapped[Gateway] = mapped_column(Enum(Gateway, name="gateway_enum"), default=Gateway.free)
    gateway_order_id: Mapped[str | None] = mapped_column(String(180), nullable=True)
    gateway_payment_id: Mapped[str | None] = mapped_column(String(180), nullable=True)
    amount: Mapped[float] = mapped_column(Numeric(10, 2))
    currency: Mapped[str] = mapped_column(String(3), default="INR")
    status: Mapped[PaymentStatus] = mapped_column(Enum(PaymentStatus, name="payment_status_enum"), default=PaymentStatus.pending)
    paid_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class Waitlist(Base):
    __tablename__ = "waitlist"
    __table_args__ = (UniqueConstraint("user_id", "event_id", "ticket_type_id", name="uq_waitlist_user_event_ticket"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_str)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"))
    event_id: Mapped[str] = mapped_column(ForeignKey("events.id"))
    ticket_type_id: Mapped[str] = mapped_column(ForeignKey("ticket_types.id"))
    position: Mapped[int] = mapped_column(Integer)
    notified_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class EventTypeDetails(Base):
    __tablename__ = "event_type_details"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_str)
    event_id: Mapped[str] = mapped_column(ForeignKey("events.id", ondelete="CASCADE"), unique=True)
    cafe_dress_code: Mapped[str | None] = mapped_column(String(120), nullable=True)
    cafe_min_age: Mapped[int | None] = mapped_column(Integer, nullable=True)
    cafe_cuisine_tags: Mapped[list | None] = mapped_column(JSON, nullable=True)
    cafe_seating_note: Mapped[str | None] = mapped_column(Text, nullable=True)
    music_genre_tags: Mapped[list | None] = mapped_column(JSON, nullable=True)
    music_artists: Mapped[list | None] = mapped_column(JSON, nullable=True)
    music_setlist: Mapped[list | None] = mapped_column(JSON, nullable=True)
    music_has_bar: Mapped[bool] = mapped_column(Boolean, default=False)
    music_standing_zones: Mapped[list | None] = mapped_column(JSON, nullable=True)
    fest_name: Mapped[str | None] = mapped_column(String(200), nullable=True)
    fest_college_name: Mapped[str | None] = mapped_column(String(200), nullable=True)
    fest_is_multi_day: Mapped[bool] = mapped_column(Boolean, default=False)
    fest_schedule: Mapped[list | None] = mapped_column(JSON, nullable=True)
    fest_stall_map_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    fest_competitions: Mapped[list | None] = mapped_column(JSON, nullable=True)
    fest_college_only: Mapped[bool] = mapped_column(Boolean, default=False)
    openmic_genre: Mapped[str | None] = mapped_column(String(80), nullable=True)
    openmic_slot_duration_min: Mapped[int | None] = mapped_column(Integer, nullable=True)
    openmic_max_performers: Mapped[int | None] = mapped_column(Integer, nullable=True)
    openmic_registration_link: Mapped[str | None] = mapped_column(Text, nullable=True)
    rooftop_view_description: Mapped[str | None] = mapped_column(Text, nullable=True)
    rooftop_weather_contingency: Mapped[str | None] = mapped_column(Text, nullable=True)
    rooftop_dress_code: Mapped[str | None] = mapped_column(String(120), nullable=True)
    foodfest_cuisine_types: Mapped[list | None] = mapped_column(JSON, nullable=True)
    foodfest_stall_count: Mapped[int | None] = mapped_column(Integer, nullable=True)
    foodfest_is_cashless: Mapped[bool] = mapped_column(Boolean, default=False)
    foodfest_token_info: Mapped[str | None] = mapped_column(Text, nullable=True)
    art_artist_names: Mapped[list | None] = mapped_column(JSON, nullable=True)
    art_medium_types: Mapped[list | None] = mapped_column(JSON, nullable=True)
    art_is_interactive: Mapped[bool] = mapped_column(Boolean, default=False)
    art_guided_tour_times: Mapped[list | None] = mapped_column(JSON, nullable=True)
    art_for_sale: Mapped[bool] = mapped_column(Boolean, default=False)
    sport_type: Mapped[str | None] = mapped_column(String(80), nullable=True)
    sport_format: Mapped[str | None] = mapped_column(String(80), nullable=True)
    sport_prize_pool: Mapped[float | None] = mapped_column(Numeric(12, 2), nullable=True)
    sport_registration_deadline: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    sport_team_size: Mapped[int | None] = mapped_column(Integer, nullable=True)
    sport_live_stream_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now_utc)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now_utc, onupdate=now_utc)

    event: Mapped["Event"] = relationship(back_populates="type_details")


class VenueTable(Base):
    __tablename__ = "venue_tables"
    __table_args__ = (UniqueConstraint("event_id", "table_number", name="uq_event_table_number"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_str)
    event_id: Mapped[str] = mapped_column(ForeignKey("events.id", ondelete="CASCADE"), index=True)
    table_number: Mapped[str] = mapped_column(String(20))
    label: Mapped[str | None] = mapped_column(String(60), nullable=True)
    capacity: Mapped[int] = mapped_column(Integer, default=2)
    category: Mapped[TableCategory] = mapped_column(Enum(TableCategory, name="table_category_enum"), default=TableCategory.standard)
    position_x: Mapped[float | None] = mapped_column(Numeric(5, 2), nullable=True)
    position_y: Mapped[float | None] = mapped_column(Numeric(5, 2), nullable=True)
    image_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    min_spend: Mapped[float | None] = mapped_column(Numeric(10, 2), nullable=True)
    status: Mapped[ReservationStatus] = mapped_column(Enum(ReservationStatus, name="table_status_enum"), default=ReservationStatus.available)
    hold_token_id: Mapped[str | None] = mapped_column(String(36), nullable=True, index=True)
    held_until: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now_utc)

    event: Mapped["Event"] = relationship(back_populates="venue_tables")
    booking: Mapped["Booking | None"] = relationship(back_populates="reserved_table", uselist=False)


class EventSeat(Base):
    __tablename__ = "event_seats"
    __table_args__ = (UniqueConstraint("event_id", "label", name="uq_event_seat_label"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_str)
    event_id: Mapped[str] = mapped_column(ForeignKey("events.id", ondelete="CASCADE"), index=True)
    label: Mapped[str] = mapped_column(String(20))
    row_label: Mapped[str] = mapped_column(String(8))
    seat_number: Mapped[int] = mapped_column(Integer)
    category: Mapped[str] = mapped_column(String(40), default="standard")
    price_premium: Mapped[float] = mapped_column(Numeric(10, 2), default=0)
    status: Mapped[ReservationStatus] = mapped_column(Enum(ReservationStatus, name="table_status_enum"), default=ReservationStatus.available)
    hold_token_id: Mapped[str | None] = mapped_column(String(36), nullable=True, index=True)
    held_until: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    booking_id: Mapped[str | None] = mapped_column(ForeignKey("bookings.id"), nullable=True)

    event: Mapped["Event"] = relationship(back_populates="seats")
    booking: Mapped["Booking | None"] = relationship(back_populates="reserved_seats")


class PortalSession(Base):
    __tablename__ = "portal_sessions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_str)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    scope: Mapped[str] = mapped_column(String(20), index=True)
    refresh_token_hash: Mapped[str] = mapped_column(String(255), index=True)
    is_revoked: Mapped[bool] = mapped_column(Boolean, default=False, index=True)
    device_info: Mapped[str | None] = mapped_column(Text, nullable=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now_utc)


class PortalLoginAttempt(Base):
    __tablename__ = "portal_login_attempts"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_str)
    email: Mapped[str] = mapped_column(String(255), index=True)
    portal_scope: Mapped[str] = mapped_column(String(20), index=True)
    ip: Mapped[str | None] = mapped_column(String(80), nullable=True)
    success: Mapped[bool] = mapped_column(Boolean, default=False)
    attempted_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now_utc)


class PortalAuditLog(Base):
    __tablename__ = "portal_audit_logs"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_str)
    actor_id: Mapped[str | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    actor_email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    actor_role: Mapped[str | None] = mapped_column(String(40), nullable=True)
    action: Mapped[str] = mapped_column(String(120), index=True)
    target_type: Mapped[str | None] = mapped_column(String(80), nullable=True)
    target_id: Mapped[str | None] = mapped_column(String(80), nullable=True)
    changes: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    ip: Mapped[str | None] = mapped_column(String(80), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now_utc, index=True)


class PlatformSetting(Base):
    __tablename__ = "platform_settings"

    key: Mapped[str] = mapped_column(String(120), primary_key=True)
    value: Mapped[dict] = mapped_column(JSON, default=dict)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    updated_by: Mapped[str | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now_utc, onupdate=now_utc)


class HostApplication(Base):
    __tablename__ = "host_applications"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_str)
    user_id: Mapped[str | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    full_name: Mapped[str] = mapped_column(String(160))
    business_name: Mapped[str | None] = mapped_column(String(180), nullable=True)
    email: Mapped[str] = mapped_column(String(255), index=True)
    city: Mapped[str] = mapped_column(String(100), index=True)
    event_types: Mapped[list | None] = mapped_column(JSON, nullable=True)
    status: Mapped[HostApplicationStatus] = mapped_column(Enum(HostApplicationStatus, name="host_application_status_enum"), default=HostApplicationStatus.pending, index=True)
    reviewed_by: Mapped[str | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now_utc)
    reviewed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
