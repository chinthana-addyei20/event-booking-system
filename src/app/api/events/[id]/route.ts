import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { eventSchema } from "@/lib/validation";
import { handleError, readJson, requireOrganizer } from "@/lib/api";
import { AppError } from "@/lib/app-error";
import { cancelEvent, updateEvent } from "@/lib/event-service";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    const event = await prisma.event.findUnique({ where: { id } });
    if (!event) throw new AppError(404, "Event not found");
    return NextResponse.json({ event });
  } catch (err) {
    return handleError(err);
  }
}

// PUT = replace the event's editable fields (organizer who owns it)
export async function PUT(req: Request, { params }: Ctx) {
  try {
    const session = await requireOrganizer();
    const { id } = await params;
    const input = eventSchema.parse(await readJson(req));
    const event = await updateEvent(session.userId, id, input);
    return NextResponse.json({ event });
  } catch (err) {
    return handleError(err);
  }
}

// DELETE = cancel the event (we keep the row so booking history stays intact)
export async function DELETE(_req: Request, { params }: Ctx) {
  try {
    const session = await requireOrganizer();
    const { id } = await params;
    await cancelEvent(session.userId, id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}
