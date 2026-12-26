import { NextResponse } from "next/server";
import { bookSchema } from "@/lib/validation";
import { handleError, readJson, requireUser } from "@/lib/api";
import { bookSeats } from "@/lib/booking-service";

type Ctx = { params: Promise<{ id: string }> };

// POST /api/events/:id/book   body: { seats: 2 }
export async function POST(req: Request, { params }: Ctx) {
  try {
    const session = await requireUser();
    const { id } = await params;
    const { seats } = bookSchema.parse(await readJson(req));
    const booking = await bookSeats(session.userId, id, seats);
    return NextResponse.json({ booking }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}
