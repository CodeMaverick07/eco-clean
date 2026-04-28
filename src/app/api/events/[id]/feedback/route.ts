import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { recomputeOrganizerTrustScore, recomputeVolunteerReliabilityScore } from "@/lib/reputation";

function isValidStarRating(value: unknown): value is number {
    return (
        typeof value === "number" &&
        Number.isInteger(value) &&
        value >= 1 &&
        value <= 5
    );
}

export async function POST(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    const session = await auth();
    if (!session?.user?.id) {
        return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const eventId = params.id;

    try {
        const body = await request.json();
        const { eventRating, organizerRating, comment } = body as {
            eventRating?: unknown;
            organizerRating?: unknown;
            comment?: unknown;
        };

        if (!isValidStarRating(eventRating) || !isValidStarRating(organizerRating)) {
            return NextResponse.json(
                { error: "Ratings must be integers between 1 and 5." },
                { status: 400 }
            );
        }

        const feedbackText =
            typeof comment === "string" && comment.trim().length > 0
                ? comment.trim().slice(0, 1000)
                : null;

        const participation = await prisma.eventParticipation.findUnique({
            where: { userId_eventId: { userId: session.user.id, eventId } },
            include: { event: { select: { status: true, organizerId: true } } },
        });

        if (!participation) {
            return NextResponse.json({ error: "Not a participant" }, { status: 403 });
        }

        if (participation.event.status !== "COMPLETED") {
            return NextResponse.json(
                { error: "Feedback can only be submitted after the event is completed." },
                { status: 400 }
            );
        }

        await prisma.eventParticipation.update({
            where: { id: participation.id },
            data: {
                rating: eventRating,
                organizerRating,
                feedback: feedbackText,
            },
        });

        // Update organizer's average rating (based on organizerRating across all their events)
        const organizerId = participation.event.organizerId;
        const organizerRatings = await prisma.eventParticipation.findMany({
            where: {
                event: { organizerId },
                organizerRating: { not: null },
            },
            select: { organizerRating: true },
        });

        const avg =
            organizerRatings.length > 0
                ? organizerRatings.reduce((sum, r) => sum + (r.organizerRating || 0), 0) /
                  organizerRatings.length
                : 0;

        await prisma.organizerProfile.upsert({
            where: { userId: organizerId },
            update: { averageRating: avg },
            create: { userId: organizerId, averageRating: avg },
        });

        // Recompute scores (best-effort)
        await Promise.allSettled([
            recomputeOrganizerTrustScore(organizerId),
            recomputeVolunteerReliabilityScore(session.user.id),
        ]);

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Feedback submit error:", error);
        return NextResponse.json({ error: "Failed to submit feedback" }, { status: 500 });
    }
}

