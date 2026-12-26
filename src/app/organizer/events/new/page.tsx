import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import EventForm from "@/components/EventForm";

export default async function NewEventPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "ORGANIZER") redirect("/");
  return <EventForm />;
}
