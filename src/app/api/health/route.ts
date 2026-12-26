import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/health - used by uptime monitors to check the app AND the database are alive
export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ status: "ok", database: "up", time: new Date().toISOString() });
  } catch {
    return NextResponse.json({ status: "error", database: "down" }, { status: 503 });
  }
}
