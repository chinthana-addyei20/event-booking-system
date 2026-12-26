// Safe to import from both server and browser code (no database imports here).
export const EVENT_CATEGORIES = ["Music", "Tech", "Sports", "Workshop", "Comedy", "Other"] as const;

export const HOLD_MINUTES = 15; // how long a PENDING booking keeps the seats
export const MAX_SEATS_PER_BOOKING = 5;
