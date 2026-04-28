import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function POST(request: NextRequest) {
    const session = await auth();
    if (!session?.user?.id) {
        return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    try {
        const { eventId, imageUrl, caption, type } = await request.json();
        if (!eventId || !imageUrl || !type) {
            return NextResponse.json(
                { error: "eventId, imageUrl and type are required" },
                { status: 400 }
            );
        }
        if (!["BEFORE", "AFTER", "DURING"].includes(type)) {
            return NextResponse.json({ error: "Invalid image type" }, { status: 400 });
        }

        const participation = await prisma.eventParticipation.findUnique({
            where: {
                userId_eventId: { userId: session.user.id, eventId },
            },
        });
        if (!participation) {
            return NextResponse.json(
                { error: "You must be a participant of this event to upload" },
                { status: 403 }
            );
        }

        const event = await prisma.event.findUnique({
            where: { id: eventId },
            select: { organizerId: true, status: true },
        });
        if (!event) {
            return NextResponse.json({ error: "Event not found" }, { status: 404 });
        }
        if (event.status !== "ONGOING") {
            return NextResponse.json(
                { error: "Before/After uploads are only allowed for ongoing events." },
                { status: 400 }
            );
        }

        const isAdmin = session.user.role === "ADMIN";
        const isOrganizer = event.organizerId === session.user.id;

        const photo = await prisma.eventGallery.create({
            data: {
                eventId,
                uploadedById: session.user.id,
                imageUrl,
                caption: caption || null,
                type,
                isApproved: isAdmin || isOrganizer,
            },
        });

        return NextResponse.json({
            success: true,
            photo,
            message: isAdmin || isOrganizer
                ? "Image uploaded successfully."
                : "Image uploaded successfully. Pending verification.",
        });
    } catch (error) {
        console.error("Gallery upload API error:", error);
        return NextResponse.json({ error: "Failed to upload image" }, { status: 500 });
    }
}

