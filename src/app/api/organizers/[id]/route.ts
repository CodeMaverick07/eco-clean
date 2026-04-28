import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const user = await prisma.user.findUnique({
            where: { id: params.id },
            select: {
                id: true,
                name: true,
                image: true,
                email: true,
                role: true,
                createdAt: true,
                organizerProfile: true,
                organizedEvents: {
                    orderBy: { date: "desc" },
                    include: {
                        _count: { select: { participants: true } },
                        participants: {
                            where: { rating: { not: null } },
                            select: {
                                rating: true,
                                organizerRating: true,
                                feedback: true,
                                user: { select: { name: true, image: true } },
                                joinedAt: true,
                            },
                        },
                        wasteReports: {
                            where: { isValid: true },
                            select: { weightKg: true },
                        },
                    },
                },
            },
        });

        if (!user || user.role === "VOLUNTEER") {
            return NextResponse.json({ error: "Organizer not found" }, { status: 404 });
        }

        // Compute aggregate stats
        const totalEvents = user.organizedEvents.length;
        const totalWasteKg = user.organizedEvents.reduce(
            (sum, e) => sum + e.wasteReports.reduce((s, r) => s + r.weightKg, 0), 0
        );
        const allRatings = user.organizedEvents.flatMap(
            (e) => e.participants.map((p) => p.rating).filter((r): r is number => r !== null)
        );
        const avgRating = allRatings.length > 0
            ? allRatings.reduce((a, b) => a + b, 0) / allRatings.length
            : 0;

        const allOrganizerRatings = user.organizedEvents.flatMap((e) =>
            e.participants
                .map((p) => p.organizerRating)
                .filter((r): r is number => r !== null && r !== undefined)
        );
        const avgOrganizerRating =
            allOrganizerRatings.length > 0
                ? allOrganizerRatings.reduce((a, b) => a + b, 0) / allOrganizerRatings.length
                : 0;
        const totalParticipants = user.organizedEvents.reduce(
            (sum, e) => sum + e._count.participants, 0
        );

        // Reviews (all feedback from all events)
        const reviews = user.organizedEvents.flatMap((e) =>
            e.participants
                .filter((p) => p.feedback)
                .map((p) => ({
                    eventTitle: e.title,
                    eventId: e.id,
                    rating: p.rating,
                    feedback: p.feedback,
                    reviewerName: p.user.name,
                    reviewerImage: p.user.image,
                    date: p.joinedAt,
                }))
        );

        return NextResponse.json({
            organizer: {
                id: user.id,
                name: user.name,
                image: user.image,
                email: user.email,
                role: user.role,
                createdAt: user.createdAt,
                bio: user.organizerProfile?.bio || null,
                isVerified: user.organizerProfile?.isVerified || false,
                trustScore: user.organizerProfile?.trustScore || 0,
                organizerBadges: user.organizerProfile?.organizerBadges || [],
            },
            stats: {
                totalEvents,
                totalWasteKg: Math.round(totalWasteKg * 10) / 10,
                avgEventRating: Math.round(avgRating * 10) / 10,
                avgOrganizerRating: Math.round(avgOrganizerRating * 10) / 10,
                totalParticipants,
                totalReviews: reviews.length,
            },
            events: user.organizedEvents.map((e) => ({
                id: e.id,
                title: e.title,
                date: e.date,
                status: e.status,
                location: e.location,
                participants: e._count.participants,
                wasteCollected: e.wasteReports.reduce((s, r) => s + r.weightKg, 0),
                avgRating: (() => {
                    const r = e.participants.map((p) => p.rating).filter((x): x is number => x !== null);
                    return r.length > 0 ? Math.round((r.reduce((a, b) => a + b, 0) / r.length) * 10) / 10 : null;
                })(),
            })),
            reviews: reviews.slice(0, 20),
        });
    } catch (error) {
        console.error("Organizer profile error:", error);
        return NextResponse.json({ error: "Failed to load organizer" }, { status: 500 });
    }
}
