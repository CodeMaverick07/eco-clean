import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET() {
    const session = await auth();
    if (!session?.user?.id || session.user.role !== "ADMIN") {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const [totalEvents, totalVolunteers, totalOrganizers, wasteAgg, openReports] =
        await Promise.all([
            prisma.event.count(),
            prisma.user.count({ where: { role: "VOLUNTEER" } }),
            prisma.user.count({ where: { role: "ORGANIZER" } }),
            prisma.wasteReport.aggregate({ _sum: { weightKg: true } }),
            prisma.abuseReport.count({ where: { status: "OPEN" } }),
        ]);

    return NextResponse.json({
        stats: {
            totalEvents,
            totalVolunteers,
            totalOrganizers,
            totalWasteKg: Math.round((wasteAgg._sum.weightKg ?? 0) * 10) / 10,
            openAbuseReports: openReports,
        },
    });
}

