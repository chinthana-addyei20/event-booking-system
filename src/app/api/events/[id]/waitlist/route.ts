import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleError, requireUser } from "@/lib/api";
import { AppError } from "@/lib/app-error";

type Ctx = { params: Promise<{ id: string }> };

// POST /api/events/:id/waitlist  - only allowed when the event is sold out
export async function POST(_req: Request, { params }: Ctx) {
  try {
    const session = await requireUser();
    const { id } = await params;

    const event = await prisma.event.findUnique({ where: { id } });
    if (!event || event.status !== "ACTIVE") throw new AppError(404, "Event not found");
    if (event.availableSeats > 0) throw new AppError(400, "Seats are available. Please book instead.");

    // upsert + unique(eventId,userId) means joining twice is harmless
    await prisma.waitlistEntry.upsert({
      where: { eventId_userId: { eventId: id, userId: session.userId } },
      update: {},
      create: { eventId: id, userId: session.userId },
    });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}
