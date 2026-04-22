import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const globalForPrisma = globalThis as unknown as {
    prisma: PrismaClient | undefined;
};

const createPrismaClient = () => {
    // Force the Postgres session to UTC so that @prisma/adapter-pg returns
    // timestamptz values with the correct +00:00 offset instead of relabeling
    // the server's local time as UTC.
    const url = new URL(process.env.DATABASE_URL!);
    if (!url.searchParams.has("options")) {
        url.searchParams.set("options", "-c TimeZone=UTC");
    }
    const adapter = new PrismaPg({ connectionString: url.toString() });
    return new PrismaClient({ adapter });
};

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
