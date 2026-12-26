import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError } from "./app-error";
import { getSession } from "./auth";

// Helpers used by every API route.

export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new AppError(400, "Request body must be valid JSON");
  }
}

export async function requireUser() {
  const session = await getSession();
  if (!session) throw new AppError(401, "Please log in first");
  return session;
}

// Role checks MUST happen on the server. Hiding a button in the UI is not security.
export async function requireOrganizer() {
  const session = await requireUser();
  if (session.role !== "ORGANIZER") throw new AppError(403, "Only organizers can do this");
  return session;
}

// One place that turns any error into a clean JSON response.
export function handleError(err: unknown) {
  if (err instanceof AppError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  if (err instanceof ZodError) {
    const first = err.issues[0];
    return NextResponse.json({ error: first?.message ?? "Invalid input" }, { status: 400 });
  }
  // Unknown error: log details on the server, send a generic message to the user.
  console.error(
    JSON.stringify({
      level: "error",
      message: err instanceof Error ? err.message : String(err),
      time: new Date().toISOString(),
    }),
  );
  return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}
