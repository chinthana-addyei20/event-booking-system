import { NextResponse } from "next/server";
import { handleError, requireUser } from "@/lib/api";
import { confirmBooking } from "@/lib/booking-service";

type Ctx = { params: Promise<{ id: string }> };

// POST /api/bookings/:id/confirm  (demo only - no real payment)
export async function POST(_req: Request, { params }: Ctx) {
  try {
    const session = await requireUser();
    const { id } = await params;
    await confirmBooking(session.userId, id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}
