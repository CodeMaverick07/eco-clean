import prisma from "@/lib/prisma";

export type Tier = {
    name: string;
    minPoints: number;
    icon: string | null;
    color: string | null;
    rankOrder: number;
};

const FALLBACK_TIERS: Tier[] = [
    { name: "Seedling", minPoints: 0, icon: "🌱", color: "#84cc16", rankOrder: 1 },
    { name: "Sprout", minPoints: 100, icon: "🌿", color: "#22c55e", rankOrder: 2 },
    { name: "Guardian", minPoints: 300, icon: "🛡️", color: "#14b8a6", rankOrder: 3 },
    { name: "Champion", minPoints: 700, icon: "🏆", color: "#f59e0b", rankOrder: 4 },
    { name: "Legend", minPoints: 1500, icon: "👑", color: "#a855f7", rankOrder: 5 },
];

export async function getImpactTiers(): Promise<Tier[]> {
    const tiers = await prisma.impactTier.findMany({
        where: { isActive: true },
        orderBy: { rankOrder: "asc" },
        select: { name: true, minPoints: true, icon: true, color: true, rankOrder: true },
    });
    if (!tiers.length) return FALLBACK_TIERS;
    return tiers;
}

export function getTierForPoints(points: number, tiers: Tier[]) {
    let current = tiers[0];
    for (const t of tiers) {
        if (points >= t.minPoints) current = t;
    }
    return current;
}

export function getNextTier(points: number, tiers: Tier[]) {
    return tiers.find((t) => t.minPoints > points) || null;
}

