import { describe, expect, it } from "vitest";
import { bookSchema, eventSchema, signupSchema } from "@/lib/validation";

const futureDate = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
const validEvent = {
  title: "Data Meetup",
  description: "A friendly meetup for data people.",
  category: "Tech",
  location: "Mangaluru",
  startsAt: futureDate,
  price: 0,
  totalSeats: 30,
};

describe("bookSchema", () => {
  it("accepts 1 to 5 seats", () => {
    expect(bookSchema.safeParse({ seats: 2 }).success).toBe(true);
  });
  it("rejects 0, too many, or decimal seats", () => {
    expect(bookSchema.safeParse({ seats: 0 }).success).toBe(false);
    expect(bookSchema.safeParse({ seats: 6 }).success).toBe(false);
    expect(bookSchema.safeParse({ seats: 1.5 }).success).toBe(false);
  });
});

describe("eventSchema", () => {
  it("accepts a valid event", () => {
    expect(eventSchema.safeParse(validEvent).success).toBe(true);
  });
  it("rejects past dates", () => {
    const past = new Date(Date.now() - 1000).toISOString();
    expect(eventSchema.safeParse({ ...validEvent, startsAt: past }).success).toBe(false);
  });
  it("rejects zero seats and negative price", () => {
    expect(eventSchema.safeParse({ ...validEvent, totalSeats: 0 }).success).toBe(false);
    expect(eventSchema.safeParse({ ...validEvent, price: -5 }).success).toBe(false);
  });
});

describe("signupSchema", () => {
  it("normalizes email and defaults role to ATTENDEE", () => {
    const r = signupSchema.parse({ name: "Asha", email: "  ASHA@Example.com ", password: "longenough1" });
    expect(r.email).toBe("asha@example.com");
    expect(r.role).toBe("ATTENDEE");
  });
  it("rejects short passwords", () => {
    expect(signupSchema.safeParse({ name: "Asha", email: "a@b.com", password: "short" }).success).toBe(false);
  });
});
