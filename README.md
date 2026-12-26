# SeatHold: Event Booking System

A full-stack event booking app where **two people can never book the last seat at the same time**.
Organizers create events with limited seats. Attendees book them, hold the seats for 15 minutes, and confirm.
A background job releases seats from bookings that were never confirmed.

Built with **Next.js (App Router) + TypeScript + Tailwind CSS + PostgreSQL (Prisma) + Redux Toolkit**.

## Features

- Sign up / log in with two roles: **organizer** and **attendee**
- Organizer: create, edit and cancel events; dashboard with seats filled %, confirmed seats, waitlist and demo revenue
- Attendee: browse and filter events, book 1 to 5 seats, confirm or cancel, see "My bookings" with a live hold countdown
- Sold-out events show a **waitlist** button
- **Double-booking prevention** using an atomic database update inside a transaction
- **Background job** that expires unconfirmed bookings and frees seats
- `/api/health` endpoint, JSON error logging, input validation on the server
- Unit tests and database integration tests (including a 6-users-one-seat race test)

> Payments are **not** real. "Confirm booking" is a demo button.

## Tech stack and why

| Tool | Why it is used here |
|---|---|
| Next.js + TypeScript | Frontend pages and REST API in one project, with type safety |
| Tailwind CSS | Fast, consistent styling |
| PostgreSQL | Relational data (users, events, bookings) and strong transaction support |
| Prisma | Type-safe database access from TypeScript |
| Zod | Validates every API input on the server |
| jose + bcryptjs | Signed login cookie (JWT) and safe password hashing |
| Redux Toolkit | Holds the event filters (honest note: plain React state would also work; Redux is used to practise it) |
| Vitest | Unit and integration tests |

## 1. Prerequisites

- **Node.js 20 or newer** (check with `node -v`)
- **Git**
- A PostgreSQL database. Pick ONE:
  - **Option A (easiest, nothing to install): Neon**. Create a free project at https://neon.tech and copy the connection string.
  - **Option B: Docker Desktop**. Run Postgres locally with the included `docker-compose.yml`.

## 2. Setup (run every command in the VS Code terminal, inside the project folder)

Open the unzipped `event-booking-system` folder in VS Code, then open a terminal (**Terminal > New Terminal**).

```bash
# 1. Install packages
npm install

# 2. Create your .env file
#    PowerShell / VS Code terminal on Windows:
Copy-Item .env.example .env
#    Git Bash / Mac / Linux:  cp .env.example .env
```

Now open `.env` and fill it in:

- **Neon (Option A):** paste your Neon connection string into **both** `DATABASE_URL` and `DIRECT_URL`.
  (Neon shows a "pooled" and a "direct" string. For local development using the same one in both is fine.)
- **Docker (Option B):** keep the default URLs, then run `docker compose up -d` first.
- Generate secrets and paste them into `AUTH_SECRET` and `CRON_SECRET` (run it twice):

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

```bash
# 3. Create the tables, database safety rules, and demo data
npm run db:setup

# 4. Start the app
npm run dev
```

Open http://localhost:3000

### Demo logins (password for both: `Password123!`)

| Role | Email |
|---|---|
| Organizer | organizer@demo.com |
| Attendee | attendee@demo.com |

## 3. Useful commands

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` / `npm start` | Production build / run it |
| `npm run db:setup` | Create tables + safety rules + demo data (safe to re-run) |
| `npm run db:studio` | Open a visual database browser |
| `npm test` | Unit tests (no database needed) |
| `npm run test:db` | Integration tests incl. the double-booking race test (needs database) |
| `npm run typecheck` | TypeScript check |

> Always use `npm run db:setup` (not only `prisma db push`). It also adds two database rules
> (see "How double booking is prevented") that Prisma's schema file cannot express.

## 4. How it works

```
Attendee clicks "Book"
   -> POST /api/events/:id/book
   -> Zod validates { seats }
   -> bookSeats() in ONE database transaction:
        1. does this user already have an active booking?  -> error
        2. UPDATE event SET availableSeats = availableSeats - N
           WHERE id = ? AND availableSeats >= N         <- atomic, only one request can win
        3. if 0 rows updated -> "sold out"
        4. INSERT booking (PENDING, expiresAt = now + 15 min)
   -> user clicks "Confirm"  -> PENDING becomes CONFIRMED
   -> not confirmed in 15 min -> job sets EXPIRED and gives seats back
```

### How double booking is prevented (3 layers)

1. **Atomic update:** `availableSeats` is decreased in a single `UPDATE ... WHERE availableSeats >= N`. Postgres locks the row, so the second simultaneous request updates 0 rows.
2. **Database CHECK constraint:** `availableSeats >= 0 AND <= totalSeats`, so even a code bug cannot oversell.
3. **Partial unique index:** one active booking per user per event, so double-clicks or parallel requests from one user are blocked.

### The background job

- Route: `GET /api/jobs/expire-bookings`, protected by `Authorization: Bearer <CRON_SECRET>`.
- It is also run **lazily** whenever someone books or views events, so seat counts are correct even if the scheduler is late.
- Vercel's free plan only runs cron **once per day** (`vercel.json`). For every 5 minutes, the included GitHub Actions workflow (`.github/workflows/expire-bookings.yml`) calls the route.

## 5. Project structure (suggested reading order)

```
prisma/schema.prisma         1. Database tables (start here)
prisma/seed.ts               2. DB safety rules + demo data
src/lib/booking-rules.ts     3. Small pure functions (easy to read, unit tested)
src/lib/booking-service.ts   4. THE core logic: book, confirm, cancel, expire
src/lib/validation.ts        5. Zod input rules
src/lib/auth.ts              6. Login cookie (JWT)
src/lib/api.ts               7. requireUser / requireOrganizer / error handling
src/app/api/**/route.ts      8. REST endpoints (thin: validate -> call service -> respond)
src/store/                   9. Redux (filters only)
src/components/              10. React components
src/app/**/page.tsx          11. Pages
tests/                       12. Unit + integration tests
```

## 6. REST API

| Method + path | Who | Purpose |
|---|---|---|
| POST `/api/auth/signup` / `login` / `logout` | public / logged in | Authentication |
| GET `/api/events` | public | List upcoming events (filters: `q`, `category`, `maxPrice`, `onlyAvailable`) |
| POST `/api/events` | organizer | Create event |
| GET `/api/events/:id` | public | Event details |
| PUT `/api/events/:id` | owner organizer | Edit event |
| DELETE `/api/events/:id` | owner organizer | Cancel event (and its active bookings) |
| POST `/api/events/:id/book` | logged in | Book seats |
| POST `/api/events/:id/waitlist` | logged in | Join waitlist (only if sold out) |
| GET `/api/bookings` | logged in | My bookings |
| POST `/api/bookings/:id/confirm` | owner | Confirm a pending booking |
| DELETE `/api/bookings/:id` | owner | Cancel a booking |
| GET `/api/jobs/expire-bookings` | secret header | Background job |
| GET `/api/health` | public | App + database health |

## 7. Database design

```
User          id, email (unique), name, passwordHash, role, createdAt
Event         id, organizerId -> User, title, description, category, location, startsAt,
              price, totalSeats, availableSeats, status (ACTIVE/CANCELLED)
Booking       id, eventId -> Event, userId -> User, seats, status
              (PENDING/CONFIRMED/CANCELLED/EXPIRED), expiresAt, createdAt
WaitlistEntry id, eventId -> Event, userId -> User, unique(eventId, userId)
```

## 8. Deploy (Vercel + Neon, both free)

1. Push this project to GitHub (the `.env` file is git-ignored, so your secrets are not uploaded).
2. On https://vercel.com import the GitHub repo.
3. In Vercel > Settings > Environment Variables add `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET`, `CRON_SECRET`.
   For Neon use the **pooled** string for `DATABASE_URL` and the **direct** string for `DIRECT_URL`.
4. Run `npm run db:setup` once on your computer with your Neon URLs in `.env` (creates the tables and demo data in Neon).
5. Deploy. Visit `https://<your-app>.vercel.app/api/health` to check it.
6. In GitHub > Settings > Secrets > Actions add `APP_URL` (your Vercel URL, no trailing slash) and `CRON_SECRET` (same value) so the 5-minute job works.

## 9. Troubleshooting

| Problem | Fix |
|---|---|
| `AUTH_SECRET is missing or too short` | Fill `AUTH_SECRET` in `.env` (at least 16 characters), restart `npm run dev` |
| `Can't reach database server` | Check `DATABASE_URL`. For Docker run `docker compose up -d`. For Neon make sure the string ends with `?sslmode=require` |
| `Environment variable not found: DIRECT_URL` | Add `DIRECT_URL` to `.env` (same value as `DATABASE_URL` is fine locally) |
| `EPERM` error during `prisma generate` on Windows | Stop `npm run dev`, close other terminals, run `npx prisma generate` again |
| Port 3000 already in use | `npm run dev -- -p 3001` |
| Integration test fails with missing table | Run `npm run db:setup` first |

## 10. Known limitations and future improvements

- No real payments (demo confirm button); no email notifications
- Waitlist is recorded but users are not auto-promoted when seats free up
- No rate limiting on login or booking endpoints
- Role is stored in the login token, so a role change needs a re-login
- Next steps: Stripe test mode, email via Resend, waitlist auto-promotion, rate limiting, end-to-end tests with Playwright
