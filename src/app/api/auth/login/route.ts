import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";
import { loginSchema } from "@/lib/validation";
import { handleError, readJson } from "@/lib/api";
import { AppError } from "@/lib/app-error";

export async function POST(req: Request) {
  try {
    const input = loginSchema.parse(await readJson(req));
    const user = await prisma.user.findUnique({ where: { email: input.email } });

    // Same message for "no such user" and "wrong password" so attackers can't find valid emails
    const ok = user ? await bcrypt.compare(input.password, user.passwordHash) : false;
    if (!user || !ok) throw new AppError(401, "Invalid email or password");

    await createSession({ userId: user.id, role: user.role, name: user.name, email: user.email });
    return NextResponse.json({ user: { id: user.id, name: user.name, role: user.role } });
  } catch (err) {
    return handleError(err);
  }
}
