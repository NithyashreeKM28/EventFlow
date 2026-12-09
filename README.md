# Samagama

Samagama is a full-stack event discovery and ticket booking project built with React, Tailwind CSS, FastAPI, SQLAlchemy, JWT auth, and a PostgreSQL-ready data model.

## What Is Included

- User-facing React pages: landing carousel, city selector, category chips, autocomplete, listings, detail page, booking flow, QR ticket, profile bookings, and map discovery.
- One public React app with embedded `/admin` and `/host` dashboards that use separate portal login systems.
- FastAPI backend: auth, users, events, venues, bookings, ticket verification, payments stub, media upload stub, and admin stats.
- Database models: users, venues, events, access policies, ticket types, bookings, payments, and waitlist.
- Booking logic: atomic seat counter update, access-policy checks, waitlist fallback, payment record, signed QR payload, and PDF URL stub.
- Local demo seed data: admin, organizer, user, venues, events, policies, and ticket types.

## Local Setup

### Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload
```

The backend runs at `http://localhost:8000`. API docs are at `http://localhost:8000/docs`.

Default demo credentials:

- Admin: `admin@eventspot.in` / `EventSpot123`
- Organizer: `organizer@eventspot.in` / `EventSpot123`
- User: `user@eventspot.in` / `EventSpot123`

By default, local development uses SQLite at `backend/eventspot.db`. To use PostgreSQL, start Docker services and set:

```env
DATABASE_URL=postgresql+asyncpg://eventspot:eventspot@localhost:5432/eventspot
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend runs at `http://localhost:5173`.

### Dashboard Logins

The same frontend also serves:

- Admin dashboard: `http://localhost:5173/admin`
- Host dashboard: `http://localhost:5173/host`

Both use `/api/portal/*`, but they store separate auth sessions:

- Admin: `eventspot_admin_auth`
- Host: `eventspot_host_auth`

## Docker Services

```bash
docker compose up -d
```

This starts PostgreSQL and Redis for production-like local development.
It also includes optional `admin-portal` and `host-portal` services, but the primary local flow uses the embedded dashboards in the main frontend.

## Integration Notes

- Google Maps: set `VITE_GOOGLE_MAPS_KEY` for the frontend and `GOOGLE_MAPS_SERVER_KEY` for backend geocoding.
- Payments: wire `STRIPE_SECRET_KEY` or Razorpay keys in `.env`; the current local flow uses a safe payment stub.
- Ticket PDFs: `backend/app/services/tickets.py` returns a local PDF URL stub. Add ReportLab or WeasyPrint generation plus S3/Cloudinary upload in that service or a Celery worker.
- Email: add SendGrid or Mailgun SMTP settings and enqueue confirmation emails from the booking route.
- Production CORS: set `FRONTEND_ORIGIN` to the deployed frontend domain.
- Portal CORS: set `ADMIN_PORTAL_URL` and `HOST_PORTAL_URL`.
- Portal JWTs: set `PORTAL_JWT_SECRET`; portal access tokens expire via `PORTAL_ACCESS_TOKEN_MINUTES`, refresh sessions via `PORTAL_SESSION_MAX_DAYS`.
- First super admin: create or promote a user by setting `users.role = 'super_admin'` in the database, then sign in at the admin dashboard.

## Useful Endpoints

- `POST /auth/register`
- `POST /auth/login`
- `GET /events`
- `GET /events/{slug}`
- `POST /tickets/book`
- `POST /tickets/verify`
- `GET /users/my-bookings`
- `GET /admin/stats`
- `POST /api/v1/host-applications`
- `POST /api/portal/auth/login`
- `GET /api/portal/admin/events`
- `GET /api/portal/host/events`
