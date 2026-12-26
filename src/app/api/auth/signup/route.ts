import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";
import { signupSchema } from "@/lib/validation";
import { handleError, readJson } from "@/lib/api";
import { AppError } from "@/lib/app-error";

export async function POST(req: Request) {
  try {
    const input = signupSchema.parse(await readJson(req));

    // Never store plain passwords. bcrypt stores a salted one-way hash.
    const passwordHash = await bcrypt.hash(input.password, 10);

    const user = await prisma.user
      .create({
        data: { name: input.name, email: input.email, passwordHash, role: input.role },
      })
      .catch((err) => {
        if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
          throw new AppError(409, "An account with this email already exists");
        }
        throw err;
      });

    await createSession({ userId: user.id, role: user.role, name: user.name, email: user.email });
    return NextResponse.json({ user: { id: user.id, name: user.name, role: user.role } }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}
