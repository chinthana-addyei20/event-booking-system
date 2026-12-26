import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { expireStaleBookings } from "@/lib/booking-service";
import { filledPercent, formatPrice } from "@/lib/booking-rules";
import CancelEventButton from "@/components/CancelEventButton";
import LocalTime from "@/components/LocalTime";
import { btnPrimary, btnSecondary } from "@/lib/ui";

export default async function OrganizerDashboard() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "ORGANIZER") redirect("/");

  await expireStaleBookings();
  const events = await prisma.event.findMany({
    where: { organizerId: session.userId },
    orderBy: { startsAt: "asc" },
    include: {
      bookings: { select: { seats: true, status: true } },
      _count: { select: { waitlist: true } },
    },
  });

  const rows = events.map((e) => {
    const confirmed = e.bookings.filter((b) => b.status === "CONFIRMED").reduce((n, b) => n + b.seats, 0);
    const pending = e.bookings.filter((b) => b.status === "PENDING").reduce((n, b) => n + b.seats, 0);
    return { event: e, confirmed, pending, revenue: confirmed * e.price, filled: filledPercent(e.totalSeats, e.availableSeats) };
  });

  const active = rows.filter((r) => r.event.status === "ACTIVE");
  const totalConfirmed = active.reduce((n, r) => n + r.confirmed, 0);
  const totalRevenue = active.reduce((n, r) => n + r.revenue, 0);
  const avgFilled = active.length ? Math.round(active.reduce((n, r) => n + r.filled, 0) / active.length) : 0;

  const stats = [
    { label: "Active events", value: String(active.length) },
    { label: "Confirmed seats", value: String(totalConfirmed) },
    { label: "Revenue (demo)", value: formatPrice(totalRevenue) },
    { label: "Average seats filled", value: `${avgFilled}%` },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Organizer dashboard</h1>
        <Link href="/organizer/events/new" className={btnPrimary}>
          Create event
        </Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-lg border border-stone-200 bg-white p-4">
            <p className="text-sm text-stone-500">{s.label}</p>
            <p className="mt-1 text-2xl font-semibold">{s.value}</p>
          </div>
        ))}
      </div>

      {rows.length === 0 ? (
        <p className="text-sm text-stone-600">You haven&apos;t created any events yet. Create your first one.</p>
      ) : (
        <div className="space-y-3">
          {rows.map(({ event, confirmed, pending, revenue, filled }) => (
            <div key={event.id} className="rounded-lg border border-stone-200 bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <Link href={`/events/${event.id}`} className="font-semibold hover:underline">
                    {event.title}
                  </Link>
                  {event.status === "CANCELLED" && (
                    <span className="ml-2 rounded bg-stone-200 px-2 py-0.5 text-xs text-stone-700">Cancelled</span>
                  )}
                  <p className="text-sm text-stone-600">
                    <LocalTime iso={event.startsAt.toISOString()} /> · {event.location}
                  </p>
                </div>
                {event.status === "ACTIVE" && (
                  <div className="flex gap-2">
                    <Link href={`/organizer/events/${event.id}/edit`} className={btnSecondary}>
                      Edit
                    </Link>
                    <CancelEventButton eventId={event.id} />
                  </div>
                )}
              </div>

              <div className="mt-3">
                <div className="flex justify-between text-xs text-stone-600">
                  <span>
                    {event.totalSeats - event.availableSeats} of {event.totalSeats} seats taken
                  </span>
                  <span>{filled}%</span>
                </div>
                <div className="mt-1 h-2 rounded bg-stone-200" role="progressbar" aria-valuenow={filled} aria-valuemin={0} aria-valuemax={100}>
                  <div className="h-2 rounded bg-violet-700" style={{ width: `${filled}%` }} />
                </div>
                <p className="mt-2 text-xs text-stone-600">
                  Confirmed: {confirmed} · On hold: {pending} · Waitlist: {event._count.waitlist} · Revenue: {formatPrice(revenue)}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
