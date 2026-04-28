import { auth } from "@/lib/auth";
import EventsClient from "./EventsClient";
import prisma from "@/lib/prisma";
import { getImpactTiers, getNextTier, getTierForPoints } from "@/lib/tiers";

export default async function EventsPage() {
    const session = await auth();
    let rewardSummary: any = null;
    if (session?.user?.id) {
        const [user, tiers] = await Promise.all([
            prisma.user.findUnique({
                where: { id: session.user.id },
                select: { points: true, badges: true, role: true, earnedBadges: { where: { isEarned: true }, select: { badgeKey: true, earnedAt: true } } },
            }),
            getImpactTiers(),
        ]);
        if (user) {
            const tier = getTierForPoints(user.points, tiers);
            const nextTier = getNextTier(user.points, tiers);
            rewardSummary = {
                points: user.points,
                badgesCount: user.badges.length,
                tier,
                nextTier,
                earnedBadges: user.earnedBadges,
                badges: user.badges,
            };
        }
    }

    return <EventsClient userRole={session?.user?.role} rewardSummary={rewardSummary} />;
}
