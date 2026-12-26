import { prisma } from "./prisma";
import { AppError } from "./app-error";
import type { EventInput } from "./validation";

export async function updateEvent(organizerId: string, eventId: string, data: EventInput) {
  return prisma.$transaction(async (tx) => {
    const current = await tx.event.findFirst({ where: { id: eventId, organizerId, status: "ACTIVE" } });
    if (!current) throw new AppError(404, "Event not found");

    // If total seats change by `delta`, available seats change by the same amount.
    // Reducing seats is only allowed if enough seats are still free (availableSeats >= -delta).
    const delta = data.totalSeats - current.totalSeats;

    const result = await tx.event.updateMany({
      where: {
        id: eventId,
        organizerId,
        totalSeats: current.totalSeats,
        availableSeats: { gte: -delta },
      },
      data: {
        title: data.title,
        description: data.description,
        category: data.category,
        location: data.location,
        startsAt: data.startsAt,
        price: data.price,
        totalSeats: data.totalSeats,
        availableSeats: { increment: delta },
      },
    });
    if (result.count === 0) {
      throw new AppError(409, "You can't reduce seats below the number already booked. Please try again.");
    }
    return tx.event.findUniqueOrThrow({ where: { id: eventId } });
  });
}

// Cancelling an event also cancels all active bookings for it.
export async function cancelEvent(organizerId: string, eventId: string) {
  await prisma.$transaction(async (tx) => {
    const result = await tx.event.updateMany({
      where: { id: eventId, organizerId, status: "ACTIVE" },
      data: { status: "CANCELLED" },
    });
    if (result.count === 0) throw new AppError(404, "Event not found");

    await tx.booking.updateMany({
      where: { eventId, status: { in: ["PENDING", "CONFIRMED"] } },
      data: { status: "CANCELLED" },
    });
  });
}
