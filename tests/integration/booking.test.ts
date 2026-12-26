// Integration tests: these use the REAL database from your .env.
// Run the seed first (npm run db:setup), then:  npm run test:db
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { bookSeats, cancelBooking, confirmBooking, expireStaleBookings } from "@/lib/booking-service";

const tag = `test-${Date.now()}`;
let organizerId = "";
let userIds: string[] = [];
const eventIds: string[] = [];

async function makeEvent(totalSeats: number) {
  const event = await prisma.event.create({
    data: {
      title: `${tag} event`,
      description: "Temporary event created by the test suite",
      category: "Tech",
      location: "Test lab",
      startsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      price: 100,
      totalSeats,
      availableSeats: totalSeats,
      organizerId,
    },
  });
  eventIds.push(event.id);
  return event;
}

beforeAll(async () => {
  const organizer = await prisma.user.create({
    data: { email: `${tag}-org@test.com`, name: "Test Organizer", passwordHash: "x", role: "ORGANIZER" },
  });
  organizerId = organizer.id;
  const users = await Promise.all(
    Array.from({ length: 6 }, (_, i) =>
      prisma.user.create({ data: { email: `${tag}-u${i}@test.com`, name: `User ${i}`, passwordHash: "x" } }),
    ),
  );
  userIds = users.map((u) => u.id);
});

afterAll(async () => {
  await prisma.booking.deleteMany({ where: { eventId: { in: eventIds } } });
  await prisma.event.deleteMany({ where: { id: { in: eventIds } } });
  await prisma.user.deleteMany({ where: { id: { in: [organizerId, ...userIds] } } });
  await prisma.$disconnect();
});

describe("double booking prevention", () => {
  it("lets only ONE of 6 simultaneous users take the last seat", async () => {
    const event = await makeEvent(1);
    const results = await Promise.allSettled(userIds.map((uid) => bookSeats(uid, event.id, 1)));

    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.filter((r) => r.status === "rejected")).toHaveLength(5);

    const fresh = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
    expect(fresh.availableSeats).toBe(0);
  });

  it("never lets availableSeats go negative with many parallel requests", async () => {
    const event = await makeEvent(3);
    await Promise.allSettled(userIds.map((uid) => bookSeats(uid, event.id, 2)));

    const fresh = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
    expect(fresh.availableSeats).toBeGreaterThanOrEqual(0);
    const held = await prisma.booking.aggregate({ where: { eventId: event.id, status: "PENDING" }, _sum: { seats: true } });
    expect(fresh.availableSeats + (held._sum.seats ?? 0)).toBe(3);
  });

  it("blocks the same user from booking the same event twice in parallel", async () => {
    const event = await makeEvent(10);
    const results = await Promise.allSettled([
      bookSeats(userIds[0], event.id, 1),
      bookSeats(userIds[0], event.id, 1),
      bookSeats(userIds[0], event.id, 1),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  });
});

describe("booking lifecycle", () => {
  it("returns seats when a booking is cancelled (only once)", async () => {
    const event = await makeEvent(5);
    const booking = await bookSeats(userIds[0], event.id, 2);
    await cancelBooking(userIds[0], booking.id);
    await expect(cancelBooking(userIds[0], booking.id)).rejects.toThrow();

    const fresh = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
    expect(fresh.availableSeats).toBe(5);
  });

  it("expires stale PENDING bookings and releases seats", async () => {
    const event = await makeEvent(5);
    const booking = await bookSeats(userIds[1], event.id, 3);
    // Pretend the hold ended 1 minute ago
    await prisma.booking.update({ where: { id: booking.id }, data: { expiresAt: new Date(Date.now() - 60_000) } });

    const count = await expireStaleBookings(event.id);
    expect(count).toBe(1);

    const fresh = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
    const b = await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } });
    expect(fresh.availableSeats).toBe(5);
    expect(b.status).toBe("EXPIRED");
  });

  it("does not confirm an expired booking", async () => {
    const event = await makeEvent(5);
    const booking = await bookSeats(userIds[2], event.id, 1);
    await prisma.booking.update({ where: { id: booking.id }, data: { expiresAt: new Date(Date.now() - 1000) } });
    await expect(confirmBooking(userIds[2], booking.id)).rejects.toThrow();
  });
});
