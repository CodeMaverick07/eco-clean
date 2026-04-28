import prisma from "@/lib/prisma";

function clamp(n: number, min: number, max: number) {
    return Math.max(min, Math.min(max, n));
}

/**
 * Organizer trust score (0-100) based on:
 * - organizer ratings (primary)
 * - completed events
 * - volunteer turnout
 */
export async function recomputeOrganizerTrustScore(organizerId: string) {
    const events = await prisma.event.findMany({
        where: { organizerId },
        select: {
            status: true,
            _count: { select: { participants: true } },
            participants: { select: { organizerRating: true } },
        },
    });

    const completedEvents = events.filter((e) => e.status === "COMPLETED").length;
    const totalParticipants = events.reduce((s, e) => s + e._count.participants, 0);

    const organizerRatings = events
        .flatMap((e) => e.participants.map((p) => p.organizerRating))
        .filter((r): r is number => r !== null && r !== undefined);

    const avgOrganizerRating =
        organizerRatings.length > 0
            ? organizerRatings.reduce((a, b) => a + b, 0) / organizerRatings.length
            : 0;

    // Score components (tuned for MVP; keep deterministic and explainable)
    const ratingScore = (avgOrganizerRating / 5) * 70; // 0..70
    const completionScore = clamp(completedEvents, 0, 10) * 2; // 0..20
    const turnoutScore = clamp(totalParticipants / 10, 0, 1) * 10; // 0..10

    const trustScore = clamp(ratingScore + completionScore + turnoutScore, 0, 100);

    await prisma.organizerProfile.upsert({
        where: { userId: organizerId },
        update: { trustScore, averageRating: avgOrganizerRating },
        create: { userId: organizerId, trustScore, averageRating: avgOrganizerRating },
    });

    await evaluateOrganizerBadges(organizerId);

    return { trustScore, avgOrganizerRating, completedEvents, totalParticipants };
}

/**
 * Volunteer reliability score (0-100) based on:
 * - completed events attended
 * - valid waste reports submitted
 * - average fraud score penalty
 */
export async function recomputeVolunteerReliabilityScore(userId: string) {
    const [participations, reports] = await Promise.all([
        prisma.eventParticipation.findMany({
            where: { userId },
            select: { event: { select: { status: true } } },
        }),
        prisma.wasteReport.findMany({
            where: { userId },
            select: { isValid: true, fraudScore: true },
        }),
    ]);

    const attendedCompleted = participations.filter((p) => p.event.status === "COMPLETED").length;
    const totalReports = reports.length;
    const validReports = reports.filter((r) => r.isValid).length;

    const avgFraud =
        totalReports > 0
            ? reports.reduce((s, r) => s + (r.fraudScore ?? 0), 0) / totalReports
            : 0;

    const attendanceScore = clamp(attendedCompleted, 0, 20) * 2; // 0..40
    const reportScore = clamp(validReports, 0, 30) * (60 / 30); // 0..60
    const fraudPenalty = clamp(avgFraud, 0, 1) * 30; // 0..30

    const reliabilityScore = clamp(attendanceScore + reportScore - fraudPenalty, 0, 100);

    await prisma.user.update({
        where: { id: userId },
        data: { reliabilityScore },
    });

    return { reliabilityScore, attendedCompleted, validReports, avgFraud };
}

export async function evaluateOrganizerBadges(organizerId: string) {
    const events = await prisma.event.findMany({
        where: { organizerId },
        include: {
            _count: { select: { participants: true } },
            wasteReports: { where: { isValid: true }, select: { weightKg: true } },
            participants: { select: { organizerRating: true } },
        },
        orderBy: { date: "asc" },
    });

    const completed = events.filter((e) => e.status === "COMPLETED");
    const totalWaste = events.reduce(
        (s, e) => s + e.wasteReports.reduce((x, r) => x + r.weightKg, 0),
        0
    );
    const allRatings = events.flatMap((e) =>
        e.participants
            .map((p) => p.organizerRating)
            .filter((x): x is number => x !== null && x !== undefined)
    );
    const avgRating =
        allRatings.length > 0
            ? allRatings.reduce((a, b) => a + b, 0) / allRatings.length
            : 0;
    const has50VolunteersSingle = events.some((e) => e._count.participants >= 50);
    const has500KgSingle = events.some(
        (e) => e.wasteReports.reduce((x, r) => x + r.weightKg, 0) >= 500
    );

    const monthSet = new Set(events.map((e) => `${e.date.getUTCFullYear()}-${e.date.getUTCMonth() + 1}`));
    const months = Array.from(monthSet)
        .map((s) => {
            const [y, m] = s.split("-").map(Number);
            return { y, m };
        })
        .sort((a, b) => (a.y === b.y ? a.m - b.m : a.y - b.y));
    let streak = 0;
    let best = 0;
    let prev: { y: number; m: number } | null = null;
    for (const cur of months) {
        if (!prev) streak = 1;
        else {
            const ny = prev.m === 12 ? prev.y + 1 : prev.y;
            const nm = prev.m === 12 ? 1 : prev.m + 1;
            streak = cur.y === ny && cur.m === nm ? streak + 1 : 1;
        }
        best = Math.max(best, streak);
        prev = cur;
    }

    const badges: string[] = [];
    if (completed.length >= 1) badges.push("first_event");
    if (has50VolunteersSingle) badges.push("crowd_puller");
    if (best >= 3) badges.push("consistent_organiser");
    if (has500KgSingle) badges.push("high_impact");
    if (avgRating >= 4.5 && events.length >= 5) badges.push("trusted_host");
    if (totalWaste >= 1000) badges.push("community_hero");

    await prisma.organizerProfile.upsert({
        where: { userId: organizerId },
        update: { organizerBadges: badges },
        create: { userId: organizerId, organizerBadges: badges },
    });

    return badges;
}

