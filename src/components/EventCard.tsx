import Link from "next/link";
import type { EventDTO } from "@/lib/types";
import { formatPrice } from "@/lib/booking-rules";
import LocalTime from "./LocalTime";
import SeatBadge from "./SeatBadge";

export default function EventCard({ event }: { event: EventDTO }) {
  return (
    <Link
      href={`/events/${event.id}`}
      className="block rounded-lg border border-stone-200 bg-white p-4 hover:border-violet-700"
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-semibold text-stone-900">{event.title}</h3>
        <span className="shrink-0 text-sm font-medium text-stone-700">{formatPrice(event.price)}</span>
      </div>
      <p className="mt-1 text-sm text-stone-600">
        <LocalTime iso={event.startsAt} />
      </p>
      <p className="text-sm text-stone-600">{event.location}</p>
      <div className="mt-3 flex items-center gap-2">
        <span className="rounded bg-stone-100 px-2 py-0.5 text-xs text-stone-700">{event.category}</span>
        <SeatBadge available={event.availableSeats} total={event.totalSeats} />
      </div>
    </Link>
  );
}
