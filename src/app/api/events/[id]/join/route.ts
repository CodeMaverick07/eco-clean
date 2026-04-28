import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function POST(
    request: Request,
    { params }: { params: { id: string } }
) {
    const session = await auth();
    if (!session?.user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const eventId = params.id;

    try {
        const event = await prisma.event.findUnique({ where: { id: eventId } });
        if (!event) {
            return NextResponse.json({ error: "Event not found" }, { status: 404 });
        }

        if (event.status === "COMPLETED") {
            return NextResponse.json(
                { error: "Cannot join a completed event" },
                { status: 400 }
            );
        }

        const existing = await prisma.eventParticipation.findUnique({
            where: {
                userId_eventId: {
                    userId: session.user.id,
                    eventId,
                },
            },
        });

        if (existing) {
            return NextResponse.json(
                { error: "Already joined this event" },
                { status: 409 }
            );
        }

        const participation = await prisma.eventParticipation.create({
            data: {
                userId: session.user.id,
                eventId,
            },
        });

        return NextResponse.json(participation, { status: 201 });
    } catch (error) {
        console.error("Join event error:", error);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 }
        );
    }
}
