import { HOLD_MINUTES } from "./constants";

// Pure functions (no database, no network) -> very easy to unit test.

export type SeatBadgeType = "SOLD_OUT" | "FEW_LEFT" | "AVAILABLE";

export function seatBadge(available: number, total: number): SeatBadgeType {
  if (available <= 0) return "SOLD_OUT";
  if (total > 0 && available / total <= 0.2) return "FEW_LEFT";
  return "AVAILABLE";
}

export function filledPercent(total: number, available: number): number {
  if (total <= 0) return 0;
  return Math.round(((total - available) / total) * 100);
}

export function holdExpiry(now: Date = new Date()): Date {
  return new Date(now.getTime() + HOLD_MINUTES * 60 * 1000);
}

export function isHoldExpired(expiresAt: Date, now: Date = new Date()): boolean {
  return expiresAt.getTime() <= now.getTime();
}

export function formatPrice(price: number): string {
  return price === 0 ? "Free" : `₹${price}`;
}
