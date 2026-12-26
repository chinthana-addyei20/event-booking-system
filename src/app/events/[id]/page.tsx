import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { expireStaleBookings } from "@/lib/booking-service";
import { formatPrice } from "@/lib/booking-rules";
import BookingPanel from "@/components/BookingPanel";
import LocalTime from "@/components/LocalTime";
import SeatBadge from "@/components/SeatBadge";

// Server Component: it talks to the database directly, no API call needed.
export default async function EventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await expireStaleBookings(id);

  const event = await prisma.event.findUnique({
    where: { id },
    include: { organizer: { select: { name: true } } },
  });
  if (!event) notFound();

  const session = await getSession();
  const activeBooking = session
    ? await prisma.booking.findFirst({
        where: { eventId: id, userId: session.userId, status: { in: ["PENDING", "CONFIRMED"] } },
        select: { id: true },
      })
    : null;

  const bookable = event.status === "ACTIVE" && event.startsAt.getTime() > Date.now();

  return (
    <div className="max-w-2xl space-y-5">
      <Link href="/events" className="text-sm text-violet-800 underline">
        Back to events
      </Link>
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">{event.title}</h1>
        {event.status === "CANCELLED" && (
          <p className="rounded-md bg-red-50 p-3 text-sm text-red-800">This event was cancelled by the organizer.</p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded bg-stone-100 px-2 py-0.5 text-xs text-stone-700">{event.category}</span>
          <SeatBadge available={event.availableSeats} total={event.totalSeats} />
        </div>
      </div>

      <dl className="grid gap-3 rounded-lg border border-stone-200 bg-white p-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-stone-500">When</dt>
          <dd className="font-medium"><LocalTime iso={event.startsAt.toISOString()} /></dd>
        </div>
        <div>
          <dt className="text-stone-500">Where</dt>
          <dd className="font-medium">{event.location}</dd>
        </div>
        <div>
          <dt className="text-stone-500">Price per seat</dt>
          <dd className="font-medium">{formatPrice(event.price)}</dd>
        </div>
        <div>
          <dt className="text-stone-500">Organizer</dt>
          <dd className="font-medium">{event.organizer.name}</dd>
        </div>
      </dl>

      <p className="whitespace-pre-line text-stone-700">{event.description}</p>

      <div className="rounded-lg border border-stone-200 bg-white p-4">
        <BookingPanel
          eventId={event.id}
          available={event.availableSeats}
          price={event.price}
          bookable={bookable}
          loggedIn={!!session}
          hasActiveBooking={!!activeBooking}
        />
      </div>
    </div>
  );
}
