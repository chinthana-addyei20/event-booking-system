import { NextResponse } from "next/server";
import { expireStaleBookings } from "@/lib/booking-service";
import { handleError } from "@/lib/api";
import { AppError } from "@/lib/app-error";

// The scheduled background job. Called by Vercel Cron (daily) and GitHub Actions (every 5 min).
// Protected with a secret so random visitors can't trigger it.
async function run(req: Request) {
  try {
    const secret = process.env.CRON_SECRET;
    if (!secret) throw new AppError(500, "CRON_SECRET is not configured");
    if (req.headers.get("authorization") !== `Bearer ${secret}`) throw new AppError(401, "Unauthorized");

    const started = Date.now();
    const expired = await expireStaleBookings();
    console.log(JSON.stringify({ level: "info", job: "expire-bookings", expired, ms: Date.now() - started }));
    return NextResponse.json({ ok: true, expired });
  } catch (err) {
    return handleError(err);
  }
}

export const GET = run;
export const POST = run;
