# Interview guide: SeatHold

Read the code in the order listed in the README before the interview. Never claim anything you cannot explain.

## 60-second pitch (say it in your own words)

"I built an event booking system with Next.js, TypeScript, Tailwind and PostgreSQL. Organizers create events with a limited number of seats, and attendees book them. The main problem I wanted to solve was double booking: if two people click Book on the last seat at the same moment, only one should succeed. I solved it with an atomic database update inside a transaction, and I added a database CHECK constraint as a safety net. Bookings are held for 15 minutes, and a background job releases seats from bookings that were never confirmed. I tested the race condition with an integration test where six users try to book one seat. Payments are not real, since I focused on the booking logic."

## What interviewers look for

Can you explain your own code, do you understand why the design is safe, and are you honest about limits.

## Questions and ready answers

**What is a race condition and how does your app prevent double booking?**
A race condition happens when two requests read the same data and both act on it. If both read "1 seat left", both would book. I avoid read-then-write. I run one `UPDATE ... SET availableSeats = availableSeats - N WHERE availableSeats >= N`. Postgres locks that row during the update, so the second request updates 0 rows and gets "sold out".

**What is a transaction and why do you need it?**
A transaction groups steps so they all succeed or all fail. Taking the seats and creating the booking row must happen together. If creating the booking failed, the seat decrease is rolled back.

**What extra protection do you have if your code has a bug?**
Two database rules: a CHECK constraint that keeps `availableSeats` between 0 and `totalSeats`, and a partial unique index allowing one active booking per user per event.

**How does the background job work? What if it fails halfway?**
It finds PENDING bookings past `expiresAt`, marks them EXPIRED and returns the seats, all inside a transaction, so a failure rolls back everything. It also runs lazily when someone books or views events, so seats are correct even if the scheduler is late. Each update checks `status = PENDING`, so running it twice cannot return seats twice.

**Why is the job triggered by GitHub Actions?**
Vercel's free plan allows cron only once a day. GitHub Actions can call the protected endpoint every 5 minutes for free.

**How do you restrict organizer actions?**
On the server. `requireOrganizer()` checks the role from the signed cookie, and queries also filter by `organizerId`, so an organizer cannot edit another organizer's event. Hiding a button in the UI is not security.

**How does login work?**
Passwords are hashed with bcrypt. After login the server creates a signed JWT and stores it in an httpOnly cookie, so browser JavaScript cannot read it. Each request verifies the signature. I wrote this myself instead of using a library to understand how it works. For a bigger product I would use Auth.js.

**Why validate on the server when the form already validates?**
Anyone can call the API directly, skipping the form. Zod validates every input on the server.

**What would you change for thousands of simultaneous users?**
Add rate limiting, caching for the events list, a queue for booking requests during very popular sales, and read replicas. I have not load-tested this, so I would not claim it handles high traffic today.

**Why Redux if the app is small?**
Honestly, it is not required. I used it for the filters to practise Redux Toolkit. In a real project I would keep this in React state or the URL.

**Why Prisma instead of raw SQL?**
Type-safe queries and easy transactions. I still used raw SQL for the CHECK constraint and the partial unique index, because Prisma's schema cannot express them.

**Why do you cancel an event instead of deleting it?**
To keep booking history and avoid broken references. Deleting would need to cascade through bookings.

**What was the hardest bug or decision?** (prepare your own real answer)
Suggestion: describe how you first thought of "check seats, then save" and why that is unsafe, and how the concurrent test proved the atomic update works.

## Live demo ideas

1. Log in as the attendee, book the last seat of "Sunday Football Meetup" (3 seats).
2. Open a second browser (or private window), log in as a new user, and try to book: it says sold out.
3. Show the dashboard filling up as organizer.
4. Run `npm run test:db` and point at the race test.
5. Show the countdown, then explain expiry.

## If you do not know an answer

Say: "I haven't worked with that yet. My understanding is ..., and I would check the documentation to confirm." Then explain what you do know.
