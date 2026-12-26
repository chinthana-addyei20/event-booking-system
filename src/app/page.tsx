import Link from "next/link";
import LocalTime from "@/components/LocalTime";
import SeatBadge from "@/components/SeatBadge";
import { getSession } from "@/lib/auth";
import { formatPrice } from "@/lib/booking-rules";
import { expireStaleBookings } from "@/lib/booking-service";
import { DEMO_ACCOUNTS, DEMO_PASSWORD, demoEnabled } from "@/lib/demo";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

async function getFeatured() {
  try {
    await expireStaleBookings(); // same freshness rule as GET /api/events
    return await prisma.event.findMany({
      where: { status: "ACTIVE", startsAt: { gte: new Date() } },
      orderBy: { startsAt: "asc" },
      take: 6,
    });
  } catch (err) {
    console.error("Could not load featured events", err);
    return null;
  }
}

const wrap = "mx-auto max-w-6xl px-5";
const h2 = "font-display text-3xl font-bold tracking-tight text-white sm:text-4xl";
const primary = "rounded-full bg-violet-600 px-6 py-3 font-semibold text-white transition hover:bg-violet-500 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-400";
const ghost = "rounded-full border border-white/20 px-6 py-3 font-semibold text-white transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-400";

const steps = [
  ["Discover an event", "Search by name or venue and filter by category, price and availability."],
  ["Hold seats for 15 minutes", "Your seats are set aside while you decide."],
  ["Confirm your booking", "Confirm before the timer ends. Unconfirmed seats are released."],
];
const features = [
  ["Temporary reservations", "Every hold lasts 15 minutes, then expires."],
  ["No double booking", "Database rules stop seats being oversold."],
  ["Live availability", "Seat counts are refreshed from the database when you load events."],
  ["Waitlist", "Join the queue when an event is sold out."],
  ["Two kinds of account", "Attendees book. Organizers run their events."],
];

export default async function HomePage() {
  const [events, session] = await Promise.all([getFeatured(), getSession()]);
  const next = events?.find((e) => e.availableSeats > 0);

  return (
    <div className="relative left-1/2 -my-8 w-screen -translate-x-1/2 bg-[#0c1020] text-slate-300">
      <section className="bg-[radial-gradient(ellipse_at_75%_0%,rgba(109,40,217,.35),transparent_60%)]">
        <div className={`${wrap} grid items-center gap-12 py-20 lg:grid-cols-[1.4fr_1fr] lg:py-28`}>
          <div>
            <h1 className="font-display text-5xl font-extrabold leading-[1.02] tracking-tight text-white sm:text-7xl">
              Your Next Experience Starts Here.
            </h1>
            <p className="mt-6 max-w-xl text-lg">
              Find events near you, hold your seats for 15 minutes and confirm when you’re ready. Nobody else can take them while the timer runs.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/events" className={primary}>Explore Events</Link>
              <Link href={session ? "/bookings" : "/signup"} className={ghost}>{session ? "My bookings" : "Get Started"}</Link>
            </div>
          </div>
          {next && (
            <Link href={`/events/${next.id}`} className="block rotate-2 rounded-3xl bg-slate-100 text-slate-900 shadow-2xl shadow-violet-950 transition hover:rotate-0 motion-reduce:transition-none">
              <div className="p-7">
                <p className="text-sm text-slate-600">Next up with seats open</p>
                <p className="font-display mt-2 text-3xl font-bold">{next.title}</p>
                <p className="mt-4"><LocalTime iso={next.startsAt.toISOString()} /></p>
                <p>{next.location}</p>
              </div>
              <div className="relative flex items-center justify-between border-t-2 border-dashed border-slate-400 p-7">
                <span className="absolute -left-3 -top-3 size-6 rounded-full bg-[#0c1020]" />
                <span className="absolute -right-3 -top-3 size-6 rounded-full bg-[#0c1020]" />
                <SeatBadge available={next.availableSeats} total={next.totalSeats} />
                <span className="font-display text-2xl font-bold">{formatPrice(next.price)}</span>
              </div>
            </Link>
          )}
        </div>
      </section>

      <section className={`${wrap} py-16`}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className={h2}>Featured events</h2>
          <Link href="/events" className="text-violet-300 underline underline-offset-4">See all events</Link>
        </div>
        {!events?.length ? (
          <p className="mt-8">{events ? "No upcoming events yet. Check back soon." : "Events couldn’t be loaded. Refresh to try again."}</p>
        ) : (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((e) => (
              <article key={e.id} className="flex flex-col rounded-2xl border border-white/10 bg-white/5 p-6 transition hover:border-violet-400/60">
                <p className="text-sm text-violet-300">{e.category}</p>
                <h3 className="font-display mt-2 text-xl font-bold text-white">{e.title}</h3>
                <p className="mt-3 text-sm"><LocalTime iso={e.startsAt.toISOString()} /></p>
                <p className="mb-5 text-sm">{e.location}</p>
                <div className="mt-auto flex items-center justify-between gap-3">
                  <SeatBadge available={e.availableSeats} total={e.totalSeats} />
                  <span className="font-semibold text-white">{formatPrice(e.price)}</span>
                </div>
                <Link href={`/events/${e.id}`} className="mt-5 rounded-full bg-white/10 py-2.5 text-center font-semibold text-white hover:bg-violet-600">
                  View Event<span className="sr-only">: {e.title}</span>
                </Link>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className={`${wrap} py-16`}>
        <h2 className={h2}>How it works</h2>
        <ol className="mt-8 grid gap-8 md:grid-cols-3">
          {steps.map(([title, text], i) => (
            <li key={title} className="border-t border-violet-400/50 pt-5">
              <span className="font-display text-4xl text-violet-300">{i + 1}</span>
              <h3 className="mt-3 text-lg font-semibold text-white">{title}</h3>
              <p className="mt-1">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className={`${wrap} py-16`}>
        <h2 className={h2}>Built for fair booking</h2>
        <dl className="mt-8 divide-y divide-white/10">
          {features.map(([title, text]) => (
            <div key={title} className="grid gap-1 py-5 sm:grid-cols-2">
              <dt className="font-display text-lg font-semibold text-white">{title}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      </section>

      {demoEnabled() && (
        <section className={`${wrap} py-16`}>
          <h2 className={h2}>Try the Demo</h2>
          {session && <p className="mt-3">Log out first to switch to a demo account.</p>}
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {Object.entries(DEMO_ACCOUNTS).map(([key, a]) => (
              <div key={key} className="rounded-2xl border border-violet-400/30 bg-violet-500/10 p-7">
                <h3 className="font-display text-2xl font-bold text-white">{a.label}</h3>
                <p className="mt-2">{a.text}</p>
                <dl className="my-5 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 break-all">
                  <dt>Email</dt><dd className="text-white">{a.email}</dd>
                  <dt>Password</dt><dd className="text-white">{DEMO_PASSWORD}</dd>
                </dl>
                <Link href={`/login?demo=${key}`} className={`${primary} inline-block`}>Use Demo Credentials</Link>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
