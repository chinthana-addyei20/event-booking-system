import { describe, expect, it } from "vitest";
import { filledPercent, formatPrice, holdExpiry, isHoldExpired, seatBadge } from "@/lib/booking-rules";

describe("seatBadge", () => {
  it("shows SOLD_OUT when no seats are left", () => {
    expect(seatBadge(0, 50)).toBe("SOLD_OUT");
  });
  it("shows FEW_LEFT at 20% or less", () => {
    expect(seatBadge(10, 50)).toBe("FEW_LEFT");
    expect(seatBadge(1, 50)).toBe("FEW_LEFT");
  });
  it("shows AVAILABLE otherwise", () => {
    expect(seatBadge(11, 50)).toBe("AVAILABLE");
  });
});

describe("filledPercent", () => {
  it("calculates the percentage of taken seats", () => {
    expect(filledPercent(50, 25)).toBe(50);
    expect(filledPercent(8, 0)).toBe(100);
  });
  it("returns 0 when total is 0 (no divide-by-zero)", () => {
    expect(filledPercent(0, 0)).toBe(0);
  });
});

describe("hold expiry", () => {
  it("expires 15 minutes after the booking time", () => {
    const now = new Date("2026-01-01T10:00:00Z");
    expect(holdExpiry(now).toISOString()).toBe("2026-01-01T10:15:00.000Z");
  });
  it("detects expired and active holds", () => {
    const now = new Date("2026-01-01T10:00:00Z");
    expect(isHoldExpired(new Date("2026-01-01T09:59:59Z"), now)).toBe(true);
    expect(isHoldExpired(new Date("2026-01-01T10:00:00Z"), now)).toBe(true);
    expect(isHoldExpired(new Date("2026-01-01T10:00:01Z"), now)).toBe(false);
  });
});

describe("formatPrice", () => {
  it("shows Free for 0", () => {
    expect(formatPrice(0)).toBe("Free");
    expect(formatPrice(250)).toBe("₹250");
  });
});
