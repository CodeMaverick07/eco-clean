import prisma from "@/lib/prisma";

// ── Badge definitions ──
export const BADGE_DEFINITIONS: Record<
    string,
    { emoji: string; label: string; description: string }
> = {
    first_step: {
        emoji: "🌱",
        label: "First Step",
        description: "Attended your first cleanup event",
    },
    eco_warrior: {
        emoji: "⚔️",
        label: "Eco Warrior",
        description: "Attended 10+ cleanup events",
    },
    waste_buster: {
        emoji: "💪",
        label: "Waste Buster",
        description: "Contributed 100+ kg of waste cleanup",
    },
    top_cleaner: {
        emoji: "🏆",
        label: "Top Cleaner",
        description: "Ranked in the top 10 volunteers",
    },
    verified_hero: {
        emoji: "✅",
        label: "Verified Hero",
        description: "Submitted 5+ validated waste reports",
    },
    century_club: {
        emoji: "💯",
        label: "Century Club",
        description: "Earned 1000+ total points",
    },
    team_player: {
        emoji: "🤝",
        label: "Team Player",
        description: "Left feedback on 5+ events",
    },
    first_cleanup: {
        emoji: "🧹",
        label: "First Cleanup",
        description: "Attended first event",
    },
    waste_warrior: {
        emoji: "♻️",
        label: "Waste Warrior",
        description: "Collected 50 kg total",
    },
    serial_volunteer: {
        emoji: "📆",
        label: "Serial Volunteer",
        description: "Attended 10+ events",
    },
    eco_champion: {
        emoji: "🥇",
        label: "Eco Champion",
        description: "Top contributor in 3+ events",
    },
    photo_pro: {
        emoji: "📸",
        label: "Photo Pro",
        description: "Uploaded 20+ approved photos/reports",
    },
    community_builder: {
        emoji: "🧑‍🤝‍🧑",
        label: "Community Builder",
        description: "Referred 5+ volunteers",
    },
    streak_keeper: {
        emoji: "🔥",
        label: "Streak Keeper",
        description: "Attended events 3 months in a row",
    },
    heavy_lifter: {
        emoji: "🏋️",
        label: "Heavy Lifter",
        description: "Single-event top waste collector",
    },
};

export const VOLUNTEER_BADGE_RULES: Record<
    string,
    { metric: string; threshold: number; audience: "VOLUNTEER" | "ORGANIZER" }
> = {
    first_cleanup: { metric: "events_attended", threshold: 1, audience: "VOLUNTEER" },
    waste_warrior: { metric: "waste_kg_total", threshold: 50, audience: "VOLUNTEER" },
    serial_volunteer: { metric: "events_attended", threshold: 10, audience: "VOLUNTEER" },
    eco_champion: { metric: "top_contributor_events", threshold: 3, audience: "VOLUNTEER" },
    photo_pro: { metric: "approved_photos", threshold: 20, audience: "VOLUNTEER" },
    community_builder: { metric: "referrals", threshold: 5, audience: "VOLUNTEER" },
    streak_keeper: { metric: "attendance_month_streak", threshold: 3, audience: "VOLUNTEER" },
    heavy_lifter: { metric: "heavy_lifter_events", threshold: 1, audience: "VOLUNTEER" },
};

// ── Points calculation ──
export function calculatePoints(wasteKg: number, isValidated: boolean): number {
    const basePoints = Math.round(wasteKg * 10); // 10 pts per kg
    const validationBonus = isValidated ? 50 : 0;
    return basePoints + validationBonus;
}

export function awardImpactPoints(impactScore: number): number {
    return Math.round(impactScore * 2);
}

// ── Badge evaluation ──
export async function evaluateBadges(userId: string): Promise<string[]> {
    const [
        eventsAttended,
        totalWasteResult,
        leaderboard,
        validatedReports,
        user,
        feedbackCount,
    ] = await Promise.all([
        prisma.eventParticipation.count({ where: { userId } }),
        prisma.wasteReport.aggregate({
            where: { userId, isValid: true },
            _sum: { weightKg: true },
        }),
        prisma.leaderboard.findUnique({ where: { userId } }),
        prisma.wasteReport.count({ where: { userId, isValid: true } }),
        prisma.user.findUnique({
            where: { id: userId },
            select: { points: true, referralCount: true },
        }),
        prisma.eventParticipation.count({
            where: { userId, feedback: { not: null } },
        }),
    ]);

    const totalWaste = totalWasteResult._sum.weightKg ?? 0;
    const rank = leaderboard?.rank ?? 999;
    const points = user?.points ?? 0;
    const badges: string[] = [];

    if (eventsAttended >= 1) badges.push("first_step");
    if (eventsAttended >= 10) badges.push("eco_warrior");
    if (totalWaste >= 100) badges.push("waste_buster");
    if (rank <= 10 && rank > 0) badges.push("top_cleaner");
    if (validatedReports >= 5) badges.push("verified_hero");
    if (points >= 1000) badges.push("century_club");
    if (feedbackCount >= 5) badges.push("team_player");

    // New badge rules (Leaderboard 2.0)
    if (eventsAttended >= 1) badges.push("first_cleanup");
    if (totalWaste >= 50) badges.push("waste_warrior");
    if (eventsAttended >= 10) badges.push("serial_volunteer");
    if (validatedReports >= 20) badges.push("photo_pro");
    if ((user as any)?.referralCount >= 5) badges.push("community_builder");

    // Top contributor calculations per event
    const userValidReports = await prisma.wasteReport.findMany({
        where: { userId, isValid: true },
        select: { eventId: true, weightKg: true, createdAt: true },
        orderBy: { createdAt: "asc" },
    });
    const byEvent = new Map<string, number>();
    userValidReports.forEach((r) =>
        byEvent.set(r.eventId, (byEvent.get(r.eventId) || 0) + r.weightKg)
    );
    const eventIds = Array.from(byEvent.keys());
    let topContributorEvents = 0;
    let heavyLifterEvents = 0;
    if (eventIds.length) {
        for (const eid of eventIds) {
            const grouped = await prisma.wasteReport.groupBy({
                by: ["userId"],
                where: { eventId: eid, isValid: true },
                _sum: { weightKg: true },
                orderBy: { _sum: { weightKg: "desc" } },
                take: 1,
            });
            const top = grouped[0];
            if (top?.userId === userId) {
                topContributorEvents += 1;
                heavyLifterEvents += 1;
            }
        }
    }
    if (topContributorEvents >= 3) badges.push("eco_champion");
    if (heavyLifterEvents >= 1) badges.push("heavy_lifter");

    // 3-month streak based on participation joinedAt
    const joins = await prisma.eventParticipation.findMany({
        where: { userId },
        select: { joinedAt: true },
        orderBy: { joinedAt: "asc" },
    });
    const monthSet = new Set(
        joins.map((j) => `${j.joinedAt.getUTCFullYear()}-${j.joinedAt.getUTCMonth() + 1}`)
    );
    const months = Array.from(monthSet)
        .map((s) => {
            const [y, m] = s.split("-").map(Number);
            return { y, m };
        })
        .sort((a, b) => (a.y === b.y ? a.m - b.m : a.y - b.y));
    let bestStreak = 0;
    let streak = 0;
    let prev: { y: number; m: number } | null = null;
    for (const cur of months) {
        if (!prev) {
            streak = 1;
        } else {
            const nextY = prev.m === 12 ? prev.y + 1 : prev.y;
            const nextM = prev.m === 12 ? 1 : prev.m + 1;
            streak = cur.y === nextY && cur.m === nextM ? streak + 1 : 1;
        }
        bestStreak = Math.max(bestStreak, streak);
        prev = cur;
    }
    if (bestStreak >= 3) badges.push("streak_keeper");

    const uniqueBadges = Array.from(new Set(badges));

    // Persist badges on user
    await prisma.user.update({
        where: { id: userId },
        data: { badges: uniqueBadges },
    });

    // Upsert badge catalog + user progress records for locked/earned display
    await Promise.all(
        Object.entries(VOLUNTEER_BADGE_RULES).map(async ([key, rule]) => {
            const def = BADGE_DEFINITIONS[key];
            if (!def) return;
            await prisma.badgeCatalog.upsert({
                where: { key },
                update: {
                    name: def.label,
                    description: def.description,
                    audience: rule.audience,
                    metric: rule.metric,
                    threshold: rule.threshold,
                    icon: def.emoji,
                },
                create: {
                    key,
                    name: def.label,
                    description: def.description,
                    audience: rule.audience,
                    metric: rule.metric,
                    threshold: rule.threshold,
                    icon: def.emoji,
                },
            });
        })
    );

    const metricValues: Record<string, number> = {
        events_attended: eventsAttended,
        waste_kg_total: totalWaste,
        top_contributor_events: topContributorEvents,
        approved_photos: validatedReports,
        referrals: (user as any)?.referralCount ?? 0,
        attendance_month_streak: bestStreak,
        heavy_lifter_events: heavyLifterEvents,
    };

    await Promise.all(
        Object.entries(VOLUNTEER_BADGE_RULES).map(async ([key, rule]) => {
            const value = metricValues[rule.metric] ?? 0;
            const progress = Math.min((value / rule.threshold) * 100, 100);
            const isEarned = uniqueBadges.includes(key);
            await prisma.userBadge.upsert({
                where: { userId_badgeKey: { userId, badgeKey: key } },
                update: {
                    progress,
                    isEarned,
                    earnedAt: isEarned ? new Date() : null,
                },
                create: {
                    userId,
                    badgeKey: key,
                    progress,
                    isEarned,
                    earnedAt: isEarned ? new Date() : null,
                },
            });
        })
    );

    return uniqueBadges;
}

// ── Leaderboard update ──
export async function updateLeaderboard(userId: string) {
    // Gather user stats
    const [eventsAttended, totalWasteResult, user] = await Promise.all([
        prisma.eventParticipation.count({ where: { userId } }),
        prisma.wasteReport.aggregate({
            where: { userId, isValid: true },
            _sum: { weightKg: true },
        }),
        prisma.user.findUnique({
            where: { id: userId },
            select: { points: true },
        }),
    ]);

    const totalWaste = totalWasteResult._sum.weightKg ?? 0;
    const totalPoints = user?.points ?? 0;

    // Upsert leaderboard entry
    await prisma.leaderboard.upsert({
        where: { userId },
        update: {
            totalPoints,
            totalEventsAttended: eventsAttended,
            totalWasteKg: totalWaste,
        },
        create: {
            userId,
            totalPoints,
            totalEventsAttended: eventsAttended,
            totalWasteKg: totalWaste,
            rank: 0,
        },
    });

    // Recalculate ranks for ALL leaderboard entries (ordered by points desc)
    const allEntries = await prisma.leaderboard.findMany({
        orderBy: { totalPoints: "desc" },
        select: { id: true },
    });

    // Batch update ranks
    const updates = allEntries.map((entry, index) =>
        prisma.leaderboard.update({
            where: { id: entry.id },
            data: { rank: index + 1 },
        })
    );

    await prisma.$transaction(updates);
}

// ── Log points activity ──
export async function logPoints(
    userId: string,
    points: number,
    reason: string
) {
    await prisma.pointsLog.create({
        data: { userId, points, reason },
    });
}
