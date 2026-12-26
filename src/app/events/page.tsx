import EventBrowser from "@/components/EventBrowser";

export const metadata = { title: "Explore events - SeatHold" };

export default function EventsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Upcoming events</h1>
        <p className="mt-1 text-sm text-stone-600">Pick an event and hold your seats for 15 minutes while you confirm.</p>
      </div>
      <EventBrowser />
    </div>
  );
}
