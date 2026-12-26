import { seatBadge } from "@/lib/booking-rules";

export default function SeatBadge({ available, total }: { available: number; total: number }) {
  const type = seatBadge(available, total);
  if (type === "SOLD_OUT") {
    return <span className="rounded bg-red-100 px-2 py-0.5 text-xs font-medium text-red-800">Sold out</span>;
  }
  if (type === "FEW_LEFT") {
    return (
      <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">
        Few seats left ({available})
      </span>
    );
  }
  return (
    <span className="rounded bg-violet-100 px-2 py-0.5 text-xs font-medium text-violet-900">{available} seats available</span>
  );
}
