"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/client-api";
import { MAX_SEATS_PER_BOOKING, HOLD_MINUTES } from "@/lib/constants";
import { formatPrice } from "@/lib/booking-rules";
import { btnPrimary, btnSecondary, inputClass } from "@/lib/ui";

type Props = {
  eventId: string;
  available: number;
  price: number;
  bookable: boolean; // event active and in the future
  loggedIn: boolean;
  hasActiveBooking: boolean;
};

export default function BookingPanel({ eventId, available, price, bookable, loggedIn, hasActiveBooking }: Props) {
  const router = useRouter();
  const [seats, setSeats] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  if (!bookable) {
    return <p className="rounded-md bg-stone-100 p-3 text-sm text-stone-700">Booking is closed for this event.</p>;
  }
  if (!loggedIn) {
    return (
      <p className="text-sm text-stone-700">
        <Link href="/login" className="font-medium text-violet-800 underline">
          Log in
        </Link>{" "}
        to book seats.
      </p>
    );
  }
  if (hasActiveBooking) {
    return (
      <p className="rounded-md bg-violet-50 p-3 text-sm text-violet-900">
        You already have a booking for this event.{" "}
        <Link href="/bookings" className="font-medium underline">
          View my bookings
        </Link>
      </p>
    );
  }

  async function book() {
    setLoading(true);
    setError(null);
    try {
      await apiFetch(`/api/events/${eventId}/book`, { method: "POST", body: JSON.stringify({ seats }) });
      router.push("/bookings");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Booking failed");
      router.refresh(); // seat count may have changed
    } finally {
      setLoading(false);
    }
  }

  async function joinWaitlist() {
    setLoading(true);
    setError(null);
    try {
      await apiFetch(`/api/events/${eventId}/waitlist`, { method: "POST" });
      setMessage("You're on the waitlist. The organizer can see your interest.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not join waitlist");
    } finally {
      setLoading(false);
    }
  }

  const maxSeats = Math.min(MAX_SEATS_PER_BOOKING, available);

  return (
    <div className="space-y-3">
      {error && (
        <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-800">
          {error}
        </p>
      )}
      {message && <p className="rounded-md bg-violet-50 p-3 text-sm text-violet-900">{message}</p>}

      {available === 0 ? (
        <button className={btnSecondary} onClick={joinWaitlist} disabled={loading || !!message}>
          Join waitlist
        </button>
      ) : (
        <>
          <div className="flex items-center gap-3">
            <label htmlFor="seats" className="text-sm font-medium text-stone-700">
              Seats
            </label>
            <select
              id="seats"
              className={`${inputClass} w-24`}
              value={seats}
              onChange={(e) => setSeats(Number(e.target.value))}
            >
              {Array.from({ length: maxSeats }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
            <span className="text-sm text-stone-700">Total: {price === 0 ? "Free" : formatPrice(price * seats)}</span>
          </div>
          <button className={btnPrimary} onClick={book} disabled={loading}>
            {loading ? "Booking…" : "Book seats"}
          </button>
          <p className="text-xs text-stone-500">
            Seats are held for {HOLD_MINUTES} minutes. Confirm the booking in &quot;My bookings&quot; before the hold ends.
          </p>
        </>
      )}
    </div>
  );
}
