import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { eventSchema } from "@/lib/validation";
import { handleError, readJson, requireOrganizer } from "@/lib/api";
import { expireStaleBookings } from "@/lib/booking-service";

// GET /api/events?q=&category=&maxPrice=&onlyAvailable=true   (public)
export async function GET(req: Request) {
  try {
    await expireStaleBookings(); // make sure seat counts are fresh

    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q")?.trim();
    const category = searchParams.get("category");
    const maxPriceRaw = searchParams.get("maxPrice");
    const maxPrice = maxPriceRaw !== null && maxPriceRaw !== "" ? Number(maxPriceRaw) : null;

    const where: Prisma.EventWhereInput = { status: "ACTIVE", startsAt: { gte: new Date() } };
    if (q) {
      where.OR = [
        { title: { contains: q, mode: "insensitive" } },
        { location: { contains: q, mode: "insensitive" } },
      ];
    }
    if (category) where.category = category;
    if (maxPrice !== null && Number.isFinite(maxPrice)) where.price = { lte: maxPrice };
    if (searchParams.get("onlyAvailable") === "true") where.availableSeats = { gt: 0 };

    const events = await prisma.event.findMany({ where, orderBy: { startsAt: "asc" }, take: 100 });
    return NextResponse.json({ events });
  } catch (err) {
    return handleError(err);
  }
}

// POST /api/events   (organizer only)
export async function POST(req: Request) {
  try {
    const session = await requireOrganizer();
    const input = eventSchema.parse(await readJson(req));
    const event = await prisma.event.create({
      data: { ...input, organizerId: session.userId, availableSeats: input.totalSeats },
    });
    return NextResponse.json({ event }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}
