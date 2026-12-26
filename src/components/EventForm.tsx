"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/client-api";
import { EVENT_CATEGORIES } from "@/lib/constants";
import { btnPrimary, btnSecondary, inputClass, labelClass } from "@/lib/ui";

type Initial = {
  id: string;
  title: string;
  description: string;
  category: string;
  location: string;
  startsAt: string; // ISO
  price: number;
  totalSeats: number;
};

// Convert an ISO date into the "YYYY-MM-DDTHH:mm" text a <input type="datetime-local"> needs
function toLocalInput(iso: string) {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

export default function EventForm({ initial }: { initial?: Initial }) {
  const router = useRouter();
  const [startsAt, setStartsAt] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Set after mount so the value uses the browser's timezone (avoids hydration mismatch)
  useEffect(() => {
    if (initial) setStartsAt(toLocalInput(initial.startsAt));
  }, [initial]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body = {
      title: f.get("title"),
      description: f.get("description"),
      category: f.get("category"),
      location: f.get("location"),
      startsAt: startsAt ? new Date(startsAt).toISOString() : "",
      price: f.get("price"),
      totalSeats: f.get("totalSeats"),
    };
    setError(null);
    setLoading(true);
    try {
      await apiFetch(initial ? `/api/events/${initial.id}` : "/api/events", {
        method: initial ? "PUT" : "POST",
        body: JSON.stringify(body),
      });
      router.push("/organizer");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save event");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="max-w-xl space-y-4 rounded-lg border border-stone-200 bg-white p-6">
      <h1 className="text-xl font-semibold">{initial ? "Edit event" : "Create event"}</h1>
      {error && (
        <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-800">
          {error}
        </p>
      )}
      <div>
        <label className={labelClass} htmlFor="title">Title</label>
        <input id="title" name="title" required defaultValue={initial?.title} className={inputClass} />
      </div>
      <div>
        <label className={labelClass} htmlFor="description">Description</label>
        <textarea id="description" name="description" required rows={4} defaultValue={initial?.description} className={inputClass} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={labelClass} htmlFor="category">Category</label>
          <select id="category" name="category" defaultValue={initial?.category ?? "Tech"} className={inputClass}>
            {EVENT_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelClass} htmlFor="location">Location</label>
          <input id="location" name="location" required defaultValue={initial?.location} className={inputClass} />
        </div>
        <div>
          <label className={labelClass} htmlFor="startsAt">Date and time</label>
          <input id="startsAt" type="datetime-local" required value={startsAt} onChange={(e) => setStartsAt(e.target.value)} className={inputClass} />
        </div>
        <div>
          <label className={labelClass} htmlFor="price">Price per seat (₹, 0 = free)</label>
          <input id="price" name="price" type="number" min={0} required defaultValue={initial?.price ?? 0} className={inputClass} />
        </div>
        <div>
          <label className={labelClass} htmlFor="totalSeats">Total seats</label>
          <input id="totalSeats" name="totalSeats" type="number" min={1} required defaultValue={initial?.totalSeats ?? 50} className={inputClass} />
        </div>
      </div>
      <div className="flex gap-3">
        <button type="submit" disabled={loading} className={btnPrimary}>
          {loading ? "Saving…" : "Save event"}
        </button>
        <button type="button" className={btnSecondary} onClick={() => router.push("/organizer")}>
          Back
        </button>
      </div>
    </form>
  );
}
