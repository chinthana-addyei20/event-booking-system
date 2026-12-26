import { PrismaClient } from "@prisma/client";

// In development Next.js reloads files often. Without this trick we would create
// a new database connection pool on every reload and run out of connections.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
