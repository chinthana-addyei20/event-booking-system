import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { expireStaleBookings } from "@/lib/booking-service";
import BookingCard, { type BookingDTO } from "@/components/BookingCard";

export default async function BookingsPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  await expireStaleBookings();
  const rows = await prisma.booking.findMany({
    where: { userId: session.userId },
    orderBy: { createdAt: "desc" },
    include: { event: { select: { id: true, title: true, startsAt: true, location: true, price: true } } },
  });

  // Dates -> ISO strings so they can be passed to Client Components
  const bookings: BookingDTO[] = rows.map((b) => ({
    id: b.id,
    seats: b.seats,
    status: b.status,
    expiresAt: b.expiresAt.toISOString(),
    event: { ...b.event, startsAt: b.event.startsAt.toISOString() },
  }));

  return (
    <div className="max-w-2xl space-y-5">
      <h1 className="text-2xl font-semibold">My bookings</h1>
      {bookings.length === 0 ? (
        <p className="text-sm text-stone-600">
          You have no bookings yet.{" "}
          <Link href="/events" className="font-medium text-violet-800 underline">
            Browse events
          </Link>
        </p>
      ) : (
        <div className="space-y-3">
          {bookings.map((b) => (
            <BookingCard key={b.id} booking={b} />
          ))}
        </div>
      )}
    </div>
  );
}
