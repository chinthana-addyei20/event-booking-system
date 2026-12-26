import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleError, requireUser } from "@/lib/api";
import { expireStaleBookings } from "@/lib/booking-service";

// GET /api/bookings - the logged-in user's bookings only
export async function GET() {
  try {
    const session = await requireUser();
    await expireStaleBookings();
    const bookings = await prisma.booking.findMany({
      where: { userId: session.userId }, // <- always filter by the logged-in user
      orderBy: { createdAt: "desc" },
      include: { event: { select: { id: true, title: true, startsAt: true, location: true, price: true } } },
    });
    return NextResponse.json({ bookings });
  } catch (err) {
    return handleError(err);
  }
}
