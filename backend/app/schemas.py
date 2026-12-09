from datetime import datetime
from pydantic import BaseModel, EmailStr, Field, field_validator

from app.models import BookingStatus, Category, EventStatus, Gateway, PaymentStatus, PolicyType, ReservationStatus, Role, SeatingMode, TableCategory, VenueType
class EventTypeDetailsCreate(BaseModel):
    cafe_dress_code: str | None = None
    cafe_min_age: int | None = Field(default=None, ge=0)
    cafe_cuisine_tags: list[str] | None = None
    cafe_seating_note: str | None = None
    music_genre_tags: list[str] | None = None
    music_artists: list[dict] | None = None
    music_setlist: list[str] | None = None
    music_has_bar: bool = False
    music_standing_zones: list[dict] | None = None
    fest_name: str | None = None
    fest_college_name: str | None = None
    fest_is_multi_day: bool = False
    fest_schedule: list[dict] | None = None
    fest_stall_map_url: str | None = None
    fest_competitions: list[dict] | None = None
    fest_college_only: bool = False
    openmic_genre: str | None = None
    openmic_slot_duration_min: int | None = Field(default=None, ge=1)
    openmic_max_performers: int | None = Field(default=None, ge=1)
    openmic_registration_link: str | None = None
    rooftop_view_description: str | None = None
    rooftop_weather_contingency: str | None = None
    rooftop_dress_code: str | None = None
    foodfest_cuisine_types: list[str] | None = None
    foodfest_stall_count: int | None = Field(default=None, ge=0)
    foodfest_is_cashless: bool = False
    foodfest_token_info: str | None = None
    art_artist_names: list[str] | None = None
    art_medium_types: list[str] | None = None
    art_is_interactive: bool = False
    art_guided_tour_times: list[str] | None = None
    art_for_sale: bool = False
    sport_type: str | None = None
    sport_format: str | None = None
    sport_prize_pool: float | None = Field(default=None, ge=0)
    sport_registration_deadline: datetime | None = None
    sport_team_size: int | None = Field(default=None, ge=1)
    sport_live_stream_url: str | None = None

    @field_validator("music_artists")
    @classmethod
    def validate_music_artists(cls, artists: list[dict] | None) -> list[dict] | None:
        if artists is None:
            return artists
        for artist in artists:
            if not isinstance(artist, dict) or not artist.get("name"):
                raise ValueError("Each music artist must include a name")
            allowed = {"name", "bio", "image_url", "set_time"}
            unknown = set(artist) - allowed
            if unknown:
                raise ValueError(f"Unsupported music artist fields: {', '.join(sorted(unknown))}")
        return artists


class EventTypeDetailsOut(EventTypeDetailsCreate):
    id: str
    model_config = {"from_attributes": True}


class VenueTableInput(BaseModel):
    id: str | None = None
    table_number: str
    label: str | None = None
    capacity: int = Field(default=2, ge=1)
    category: TableCategory = TableCategory.standard
    position_x: float | None = Field(default=None, ge=0, le=100)
    position_y: float | None = Field(default=None, ge=0, le=100)
    image_url: str | None = None
    min_spend: float | None = Field(default=None, ge=0)
    notes: str | None = None


class VenueTableCreate(BaseModel):
    table_number: str
    label: str | None = None
    capacity: int = Field(default=2, ge=1)
    category: TableCategory = TableCategory.standard
    position_x: float | None = Field(default=None, ge=0, le=100)
    position_y: float | None = Field(default=None, ge=0, le=100)
    image_url: str | None = None
    min_spend: float | None = Field(default=None, ge=0)
    notes: str | None = None


class VenueTableUpdate(BaseModel):
    table_number: str | None = None
    label: str | None = None
    capacity: int | None = Field(default=None, ge=1)
    category: TableCategory | None = None
    position_x: float | None = Field(default=None, ge=0, le=100)
    position_y: float | None = Field(default=None, ge=0, le=100)
    image_url: str | None = None
    min_spend: float | None = Field(default=None, ge=0)
    notes: str | None = None


class VenueTableResponse(VenueTableCreate):
    id: str
    event_id: str
    status: ReservationStatus
    held_until: datetime | None = None

    model_config = {"from_attributes": True}


class TokenPair(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class UserCreate(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    email: EmailStr
    password: str = Field(min_length=8)
    phone: str | None = None
    college_id: str | None = None
    college_name: str | None = None


class UserOut(BaseModel):
    id: str
    name: str
    email: EmailStr
    phone: str | None
    college_id: str | None
    college_name: str | None
    role: Role
    verified: bool

    model_config = {"from_attributes": True}


class VenueOut(BaseModel):
    id: str
    name: str
    type: VenueType
    address: str
    city: str
    state: str
    country: str
    lat: float
    lng: float
    image_url: str | None
    capacity: int

    model_config = {"from_attributes": True}


class AccessPolicyOut(BaseModel):
    policy_type: PolicyType
    allowed_college_names: str
    allowed_email_domains: str
    min_age: int | None
    require_college_id: bool
    notes: str

    model_config = {"from_attributes": True}


class TicketTypeOut(BaseModel):
    id: str
    name: str
    price: float
    total_seats: int
    seats_booked: int
    max_per_user: int
    perks: str

    model_config = {"from_attributes": True}


class TicketTypeInput(BaseModel):
    id: str | None = None
    name: str = Field(min_length=1, max_length=120)
    price: float = Field(default=0, ge=0)
    total_seats: int = Field(ge=1)
    max_per_user: int = Field(default=6, ge=1, le=10)
    perks: str = ""


class EventOut(BaseModel):
    id: str
    title: str
    slug: str
    description: str
    category: Category
    start_at: datetime
    end_at: datetime
    banner_image_url: str
    status: EventStatus
    is_featured: bool
    seating_mode: SeatingMode = SeatingMode.none
    seat_map_config: dict | None = None
    type_details: EventTypeDetailsOut | None = None
    tables_available: int = 0
    seats_available: int = 0
    type_details_summary: dict = Field(default_factory=dict)
    venue: VenueOut
    ticket_types: list[TicketTypeOut]
    access_policy: AccessPolicyOut | None = None

    model_config = {"from_attributes": True}


class EventCreate(BaseModel):
    title: str
    slug: str
    description: str
    venue_id: str
    category: Category
    start_at: datetime
    end_at: datetime
    banner_image_url: str
    is_featured: bool = False
    seating_mode: SeatingMode = SeatingMode.none
    seat_map_config: dict | None = None
    type_details: EventTypeDetailsCreate | None = None
    ticket_types: list[TicketTypeInput] = Field(default_factory=list)


class EventUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    category: Category | None = None
    start_at: datetime | None = None
    end_at: datetime | None = None
    banner_image_url: str | None = None
    is_featured: bool | None = None
    seating_mode: SeatingMode | None = None
    seat_map_config: dict | None = None
    type_details: EventTypeDetailsCreate | None = None


class BookingCreate(BaseModel):
    ticket_type_id: str
    quantity: int = Field(ge=1, le=10)
    attendee_name: str
    attendee_email: EmailStr
    attendee_phone: str
    college_id: str | None = None
    gateway: Gateway = Gateway.free
    hold_token: str | None = None
    reserved_table_id: str | None = None
    seat_ids: list[str] | None = None
    seat_preferences: dict | None = None


class BookingOut(BaseModel):
    id: str
    event_id: str
    ticket_type_id: str
    quantity: int
    total_price: float
    status: BookingStatus
    qr_token: str | None
    pdf_url: str | None
    booked_at: datetime
    reserved_table_id: str | None = None
    seat_preferences: dict | None = None
    event: EventOut
    ticket_type: TicketTypeOut

    model_config = {"from_attributes": True}


class PaymentOut(BaseModel):
    id: str
    booking_id: str
    gateway: Gateway
    amount: float
    currency: str
    status: PaymentStatus

    model_config = {"from_attributes": True}


class VerifyTicketRequest(BaseModel):
    qr_token: str
    event_id: str


class VerifyTicketResponse(BaseModel):
    valid: bool
    message: str
    booking_id: str | None = None


class SeatHoldRequest(BaseModel):
    seat_ids: list[str] | None = Field(default=None, max_length=10)
    table_id: str | None = None


class SeatHoldResponse(BaseModel):
    hold_token: str
    expires_at: datetime
    held_seats: list[str] | None = None
    held_table: VenueTableResponse | None = None
    hold_seconds: int | None = None


class SeatReleaseRequest(BaseModel):
    hold_token: str


class SeatMapUpdate(BaseModel):
    seating_mode: SeatingMode
    seat_map_config: dict | None = None
    tables: list[VenueTableInput] = Field(default_factory=list)
