import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET() {
    const session = await auth();
    if (!session?.user?.id) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (session.user.role !== "ORGANIZER" && session.user.role !== "ADMIN") {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const profile = await prisma.organizerProfile.findUnique({
        where: { userId: session.user.id },
        select: { lastReportsVisitedAt: true },
    });

    const since = profile?.lastReportsVisitedAt || new Date(0);

    // Reports for organizer's events
    const count = await prisma.aiStatReport.count({
        where: {
            organizerId: session.user.id,
            createdAt: { gt: since },
        },
    });

    return NextResponse.json({ unread: count, since: since.toISOString() });
}

