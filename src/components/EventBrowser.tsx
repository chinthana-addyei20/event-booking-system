"use client";
import { useEffect, useState } from "react";
import type { EventDTO } from "@/lib/types";
import { useAppSelector } from "@/store/hooks";
import EventCard from "./EventCard";
import EventFilters from "./EventFilters";

export default function EventBrowser() {
  const filters = useAppSelector((s) => s.filters);
  const [events, setEvents] = useState<EventDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Re-fetch whenever a filter changes. The 300ms delay ("debounce") avoids sending a
  // request for every single keystroke; AbortController cancels the outdated request.
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (filters.search) params.set("q", filters.search);
        if (filters.category) params.set("category", filters.category);
        if (filters.maxPrice !== null) params.set("maxPrice", String(filters.maxPrice));
        if (filters.onlyAvailable) params.set("onlyAvailable", "true");

        const res = await fetch(`/api/events?${params.toString()}`, { signal: controller.signal });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Could not load events");
        setEvents(data.events);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setError(err instanceof Error ? err.message : "Could not load events");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [filters]);

  return (
    <div className="space-y-5">
      <EventFilters />
      {error && <p className="rounded-md bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {loading && <p className="text-sm text-stone-500">Loading events…</p>}
      {!loading && !error && events.length === 0 && (
        <p className="text-sm text-stone-600">No events match these filters. Try resetting them.</p>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {events.map((e) => (
          <EventCard key={e.id} event={e} />
        ))}
      </div>
    </div>
  );
}
