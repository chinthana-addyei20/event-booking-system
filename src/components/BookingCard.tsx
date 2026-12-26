"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/client-api";
import { formatPrice } from "@/lib/booking-rules";
import { btnDanger, btnPrimary } from "@/lib/ui";
import LocalTime from "./LocalTime";

export type BookingDTO = {
  id: string;
  seats: number;
  status: "PENDING" | "CONFIRMED" | "CANCELLED" | "EXPIRED";
  expiresAt: string;
  event: { id: string; title: string; startsAt: string; location: string; price: number };
};

const statusStyle: Record<BookingDTO["status"], string> = {
  PENDING: "bg-amber-100 text-amber-900",
  CONFIRMED: "bg-violet-100 text-violet-900",
  CANCELLED: "bg-stone-200 text-stone-700",
  EXPIRED: "bg-stone-200 text-stone-700",
};

function Countdown({ expiresAt, onDone }: { expiresAt: string; onDone: () => void }) {
  const [left, setLeft] = useState<number | null>(null);
  const firedRef = useRef(false); // make sure we reload only once when the hold ends

  useEffect(() => {
    const target = new Date(expiresAt).getTime();
    const tick = () => setLeft(Math.max(0, Math.floor((target - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [expiresAt]);

  useEffect(() => {
    if (left === 0 && !firedRef.current) {
      firedRef.current = true;
      onDone(); // hold ended -> reload so the server marks it EXPIRED
    }
  }, [left, onDone]);

  if (left === null) return null;
  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  return <span className="text-sm text-amber-900">Hold ends in {mm}:{ss}</span>;
}

export default function BookingCard({ booking }: { booking: BookingDTO }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function act(url: string, method: "POST" | "DELETE") {
    setLoading(true);
    setError(null);
    try {
      await apiFetch(url, { method });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  const active = booking.status === "PENDING" || booking.status === "CONFIRMED";
  const total = booking.event.price * booking.seats;

  return (
    <div className="rounded-lg border border-stone-200 bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <Link href={`/events/${booking.event.id}`} className="font-semibold text-stone-900 hover:underline">
            {booking.event.title}
          </Link>
          <p className="text-sm text-stone-600">
            <LocalTime iso={booking.event.startsAt} /> · {booking.event.location}
          </p>
          <p className="text-sm text-stone-600">
            {booking.seats} seat{booking.seats > 1 ? "s" : ""} · {total === 0 ? "Free" : formatPrice(total)}
          </p>
        </div>
        <span className={`rounded px-2 py-0.5 text-xs font-medium ${statusStyle[booking.status]}`}>{booking.status}</span>
      </div>

      {error && (
        <p role="alert" className="mt-3 rounded-md bg-red-50 p-2 text-sm text-red-800">
          {error}
        </p>
      )}

      {booking.status === "PENDING" && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Countdown expiresAt={booking.expiresAt} onDone={() => router.refresh()} />
          <button className={btnPrimary} disabled={loading} onClick={() => act(`/api/bookings/${booking.id}/confirm`, "POST")}>
            Confirm booking
          </button>
          <button className={btnDanger} disabled={loading} onClick={() => act(`/api/bookings/${booking.id}`, "DELETE")}>
            Cancel
          </button>
          <span className="text-xs text-stone-500">Demo: no real payment</span>
        </div>
      )}
      {booking.status === "CONFIRMED" && active && (
        <div className="mt-3">
          <button
            className={btnDanger}
            disabled={loading}
            onClick={() => {
              if (window.confirm("Cancel this booking?")) act(`/api/bookings/${booking.id}`, "DELETE");
            }}
          >
            Cancel booking
          </button>
        </div>
      )}
      {booking.status === "EXPIRED" && (
        <p className="mt-3 text-sm text-stone-600">The 15-minute hold ended, so the seats were released.</p>
      )}
    </div>
  );
}
