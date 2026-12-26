import { NextResponse } from "next/server";
import { handleError, requireUser } from "@/lib/api";
import { cancelBooking } from "@/lib/booking-service";

type Ctx = { params: Promise<{ id: string }> };

// DELETE /api/bookings/:id = cancel my booking
export async function DELETE(_req: Request, { params }: Ctx) {
  try {
    const session = await requireUser();
    const { id } = await params;
    await cancelBooking(session.userId, id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}
