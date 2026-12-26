import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { AppError } from "./app-error";
import { holdExpiry } from "./booking-rules";

// ---------------------------------------------------------------------------
// THE IMPORTANT FILE. This is where double booking is prevented.
//
// The trick: never "read seats, check in JS, then write".  Two requests could both
// read "1 seat left" and both write. Instead we do ONE atomic database statement:
//
//   UPDATE "Event" SET "availableSeats" = "availableSeats" - N
//   WHERE id = ? AND "availableSeats" >= N
//
// Postgres locks the row while updating, so only one request can win the last seat.
// The other gets count = 0 and we return "sold out".
//
// Two extra safety nets live in the database itself (see prisma/seed.ts):
//   - CHECK (availableSeats >= 0)
//   - unique index: one active (PENDING/CONFIRMED) booking per user per event
// ---------------------------------------------------------------------------

export async function bookSeats(userId: string, eventId: string, seats: number) {
  // Free up seats held by expired bookings first (so they don't block real users).
  await expireStaleBookings(eventId);

  try {
    return await prisma.$transaction(async (tx) => {
      const existing = await tx.booking.findFirst({
        where: { eventId, userId, status: { in: ["PENDING", "CONFIRMED"] } },
      });
      if (existing) throw new AppError(409, "You already have a booking for this event");

      const event = await tx.event.findUnique({ where: { id: eventId } });
      if (!event || event.status !== "ACTIVE") throw new AppError(404, "Event not found");
      if (event.startsAt.getTime() <= Date.now()) throw new AppError(400, "This event has already started");

      // The atomic "take seats only if enough are left" statement
      const updated = await tx.event.updateMany({
        where: { id: eventId, availableSeats: { gte: seats } },
        data: { availableSeats: { decrement: seats } },
      });
      if (updated.count === 0) {
        const fresh = await tx.event.findUnique({ where: { id: eventId }, select: { availableSeats: true } });
        const left = fresh?.availableSeats ?? 0;
        throw new AppError(409, left === 0 ? "Sorry, this event is sold out" : `Only ${left} seat(s) left`);
      }

      return tx.booking.create({
        data: { eventId, userId, seats, status: "PENDING", expiresAt: holdExpiry() },
      });
    });
  } catch (err) {
    // The unique index caught a double-click / parallel request from the same user
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      throw new AppError(409, "You already have a booking for this event");
    }
    throw err;
  }
}

// PENDING -> CONFIRMED, only if the hold has not expired. (Demo: no real payment.)
export async function confirmBooking(userId: string, bookingId: string) {
  const result = await prisma.booking.updateMany({
    where: { id: bookingId, userId, status: "PENDING", expiresAt: { gt: new Date() } },
    data: { status: "CONFIRMED" },
  });
  if (result.count === 0) {
    throw new AppError(409, "This booking can't be confirmed. It may have expired or been cancelled.");
  }
}

// PENDING/CONFIRMED -> CANCELLED and give the seats back.
export async function cancelBooking(userId: string, bookingId: string) {
  await prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findFirst({ where: { id: bookingId, userId } });
    if (!booking) throw new AppError(404, "Booking not found");

    // The status check inside updateMany means seats are returned only ONCE,
    // even if the user double-clicks Cancel.
    const result = await tx.booking.updateMany({
      where: { id: bookingId, status: { in: ["PENDING", "CONFIRMED"] } },
      data: { status: "CANCELLED" },
    });
    if (result.count === 0) throw new AppError(409, "This booking is already cancelled or expired");

    await tx.event.update({
      where: { id: booking.eventId },
      data: { availableSeats: { increment: booking.seats } },
    });
  });
}

// The "background job": PENDING bookings past their expiry become EXPIRED and seats return.
// Called by (1) the scheduled job route and (2) lazily when someone books or views events,
// so seats are correct even if the scheduler is late.
export async function expireStaleBookings(eventId?: string): Promise<number> {
  return prisma.$transaction(async (tx) => {
    const stale = await tx.booking.findMany({
      where: {
        status: "PENDING",
        expiresAt: { lte: new Date() },
        ...(eventId ? { eventId } : {}),
      },
      select: { id: true, eventId: true, seats: true },
      take: 200, // keep each run small
    });

    let expired = 0;
    for (const b of stale) {
      // Status guard: if the user confirmed a moment ago, this updates 0 rows and we skip it.
      const res = await tx.booking.updateMany({
        where: { id: b.id, status: "PENDING" },
        data: { status: "EXPIRED" },
      });
      if (res.count === 1) {
        await tx.event.update({
          where: { id: b.eventId },
          data: { availableSeats: { increment: b.seats } },
        });
        expired++;
      }
    }
    return expired;
  });
}
