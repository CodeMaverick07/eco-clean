import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET() {
    const session = await auth();
    if (!session?.user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const participations = await prisma.eventParticipation.findMany({
            where: { userId: session.user.id },
            include: {
                event: {
                    select: {
                        id: true,
                        title: true,
                        date: true,
                        status: true,
                    },
                },
            },
            orderBy: { joinedAt: "desc" },
        });

        const events = participations.map((p) => p.event);

        return NextResponse.json({ events });
    } catch (error) {
        console.error("Fetch user events error:", error);
        return NextResponse.json(
            { error: "Failed to fetch events" },
            { status: 500 }
        );
    }
}
