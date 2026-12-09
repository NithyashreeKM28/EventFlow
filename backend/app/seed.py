from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import hash_password
from app.models import AccessPolicy, Category, Event, PolicyType, Role, TicketType, User, Venue, VenueType


async def seed_demo_data(db: AsyncSession) -> None:
    existing = (await db.execute(select(User).where(User.email == "admin@eventspot.in"))).scalar_one_or_none()
    if existing:
        return

    admin = User(
        name="Samagama Admin",
        email="admin@eventspot.in",
        password_hash=hash_password("EventSpot123"),
        role=Role.admin,
        verified=True,
    )
    organizer = User(
        name="Namma Events",
        email="organizer@eventspot.in",
        password_hash=hash_password("EventSpot123"),
        role=Role.organizer,
        verified=True,
    )
    user = User(
        name="Demo User",
        email="user@eventspot.in",
        password_hash=hash_password("EventSpot123"),
        college_id="VTU-2026-001",
        college_name="VTU",
        verified=True,
    )
    db.add_all([admin, organizer, user])
    await db.flush()

    venues = [
        Venue(name="Palace Grounds", type=VenueType.outdoor, address="Jayamahal, Bengaluru", city="Bengaluru", state="Karnataka", lat=12.9986, lng=77.5920, capacity=5000, organizer_id=organizer.id, image_url="https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=1200&q=80"),
        Venue(name="RVCE Innovation Hall", type=VenueType.college, address="Mysore Road, Bengaluru", city="Bengaluru", state="Karnataka", lat=12.9237, lng=77.4987, capacity=600, organizer_id=organizer.id, image_url="https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1200&q=80"),
        Venue(name="Kala Mandira", type=VenueType.other, address="Vinoba Road, Mysuru", city="Mysuru", state="Karnataka", lat=12.3119, lng=76.6450, capacity=900, organizer_id=organizer.id, image_url="https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=1200&q=80"),
    ]
    db.add_all(venues)
    await db.flush()

    now = datetime.now(timezone.utc)
    events = [
        Event(title="Neon Nights Music Fest", slug="neon-nights-music-fest", description="A high-energy indie and electronic music festival with food popups, immersive light design, and late-night headline sets.", venue_id=venues[0].id, organizer_id=organizer.id, category=Category.music, start_at=now + timedelta(days=18), end_at=now + timedelta(days=18, hours=5), banner_image_url="https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1600&q=80", is_featured=True),
        Event(title="Campus AI Builders Summit", slug="campus-ai-builders-summit", description="Hands-on workshops, founder talks, and demos for students building AI products.", venue_id=venues[1].id, organizer_id=organizer.id, category=Category.tech, start_at=now + timedelta(days=9), end_at=now + timedelta(days=9, hours=7), banner_image_url="https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=1600&q=80", is_featured=True),
        Event(title="Mysuru Food Trail Weekend", slug="mysuru-food-trail-weekend", description="Taste regional favorites, coffee roasters, dessert studios, and chef-led tasting sessions.", venue_id=venues[2].id, organizer_id=organizer.id, category=Category.food, start_at=now + timedelta(days=24), end_at=now + timedelta(days=25), banner_image_url="https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=1600&q=80", is_featured=True),
        Event(title="Standup Under The Stars", slug="standup-under-the-stars", description="A breezy comedy evening with touring comics and local openers.", venue_id=venues[0].id, organizer_id=organizer.id, category=Category.comedy, start_at=now + timedelta(days=12), end_at=now + timedelta(days=12, hours=3), banner_image_url="https://images.unsplash.com/photo-1527224857830-43a7acc85260?auto=format&fit=crop&w=1600&q=80", is_featured=False),
    ]
    db.add_all(events)
    await db.flush()

    for event in events:
        db.add_all([
            TicketType(event_id=event.id, name="General", price=0 if event.category == Category.tech else 499, total_seats=300, seats_booked=38, max_per_user=4, perks="Entry access"),
            TicketType(event_id=event.id, name="VIP", price=1499, total_seats=80, seats_booked=22, max_per_user=2, perks="Priority entry, front area, lounge access"),
        ])
    db.add(AccessPolicy(event_id=events[1].id, policy_type=PolicyType.college_only, allowed_college_names="VTU,RVCE,BMSCE", require_college_id=True, notes="This event is for VTU-affiliated students only."))
    await db.commit()
