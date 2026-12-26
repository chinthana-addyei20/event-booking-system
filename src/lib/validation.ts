import { z } from "zod";
import { EVENT_CATEGORIES, MAX_SEATS_PER_BOOKING } from "./constants";

// Server-side validation. Never trust the browser: anyone can call the API directly.

export const signupSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(60),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  // bcrypt only uses the first 72 bytes, so we cap the length
  password: z.string().min(8, "Password must be at least 8 characters").max(72),
  role: z.enum(["ORGANIZER", "ATTENDEE"]).default("ATTENDEE"),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

export const eventSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(100),
  description: z.string().trim().min(10, "Description must be at least 10 characters").max(2000),
  category: z.enum(EVENT_CATEGORIES, { errorMap: () => ({ message: "Choose a category" }) }),
  location: z.string().trim().min(2, "Location is required").max(200),
  startsAt: z.coerce
    .date({ errorMap: () => ({ message: "Enter a valid date and time" }) })
    .refine((d) => d.getTime() > Date.now(), "Event date must be in the future"),
  price: z.coerce.number().int("Price must be a whole number").min(0, "Price cannot be negative").max(100000),
  totalSeats: z.coerce.number().int("Seats must be a whole number").min(1, "Need at least 1 seat").max(10000),
});

export const bookSchema = z.object({
  seats: z.coerce
    .number()
    .int("Seats must be a whole number")
    .min(1, "Book at least 1 seat")
    .max(MAX_SEATS_PER_BOOKING, `You can book at most ${MAX_SEATS_PER_BOOKING} seats at once`),
});

export type EventInput = z.infer<typeof eventSchema>;
