"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/client-api";
import { btnDanger } from "@/lib/ui";

export default function CancelEventButton({ eventId }: { eventId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function cancel() {
    if (!window.confirm("Cancel this event? All active bookings will be cancelled too.")) return;
    setLoading(true);
    try {
      await apiFetch(`/api/events/${eventId}`, { method: "DELETE" });
      router.refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Could not cancel event");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button className={btnDanger} onClick={cancel} disabled={loading}>
      Cancel event
    </button>
  );
}
