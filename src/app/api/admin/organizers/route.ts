import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET() {
    const session = await auth();
    if (!session?.user?.id || session.user.role !== "ADMIN") {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const organizers = await prisma.user.findMany({
        where: { role: { in: ["ORGANIZER", "ADMIN"] } },
        select: {
            id: true,
            name: true,
            email: true,
            image: true,
            organizerProfile: {
                select: { id: true, isVerified: true, totalEventsOrganized: true },
            },
            _count: { select: { organizedEvents: true } },
        },
        orderBy: { name: "asc" },
    });

    return NextResponse.json({ organizers });
}
