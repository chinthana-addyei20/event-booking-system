import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import EventForm from "@/components/EventForm";

export default async function EditEventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "ORGANIZER") redirect("/");

  // Only the owner can edit: filter by organizerId too
  const event = await prisma.event.findFirst({ where: { id, organizerId: session.userId, status: "ACTIVE" } });
  if (!event) notFound();

  return (
    <EventForm
      initial={{
        id: event.id,
        title: event.title,
        description: event.description,
        category: event.category,
        location: event.location,
        startsAt: event.startsAt.toISOString(),
        price: event.price,
        totalSeats: event.totalSeats,
      }}
    />
  );
}
