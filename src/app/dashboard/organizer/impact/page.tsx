import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import { Award, BarChart3, Gift, Recycle, Users } from "lucide-react";
import RedeemRewardButton from "./redeem-button";

const ORGANIZER_BADGES = [
    { key: "first_event", label: "First Event", desc: "Created and completed first event", threshold: 1 },
    { key: "crowd_puller", label: "Crowd Puller", desc: "50+ volunteers in a single event", threshold: 50 },
    { key: "consistent_organiser", label: "Consistent Organiser", desc: "Ran events 3 months in a row", threshold: 3 },
    { key: "high_impact", label: "High Impact", desc: "Single event collected 500+ kg", threshold: 500 },
    { key: "trusted_host", label: "Trusted Host", desc: "Average rating 4.5+ across 5 events", threshold: 4.5 },
    { key: "community_hero", label: "Community Hero", desc: "Total impact exceeds 1000 kg", threshold: 1000 },
];

export default async function OrganizerImpactHubPage() {
    const session = await auth();
    if (!session?.user?.id) redirect("/login");
    if (session.user.role !== "ORGANIZER" && session.user.role !== "ADMIN") redirect("/dashboard");

    const [events, profile, user, rewards, redemptions] = await Promise.all([
        prisma.event.findMany({
            where: { organizerId: session.user.id },
            include: {
                _count: { select: { participants: true } },
                wasteReports: { where: { isValid: true }, select: { weightKg: true } },
            },
            orderBy: { date: "asc" },
        }),
        prisma.organizerProfile.findUnique({ where: { userId: session.user.id } }),
        prisma.user.findUnique({ where: { id: session.user.id }, select: { points: true } }),
        prisma.rewardCatalog.findMany({ where: { isActive: true }, orderBy: { requiredPoints: "asc" } }),
        prisma.rewardRedemption.findMany({ where: { organizerId: session.user.id } }),
    ]);

    const totalWaste = events.reduce((s, e) => s + e.wasteReports.reduce((x, r) => x + r.weightKg, 0), 0);
    const totalVolunteers = events.reduce((s, e) => s + e._count.participants, 0);
    const totalEvents = events.length;
    const co2Offset = Math.round(totalWaste * 2.5 * 10) / 10;
    const treesEq = Math.round(totalWaste * 0.4 * 10) / 10;
    const carTripsOffset = Math.round(totalWaste * 0.12 * 10) / 10;

    const earned = new Set(profile?.organizerBadges || []);
    const redemptionMap = new Map(redemptions.map((r) => [r.rewardKey, r]));

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-gray-900">Organizer Impact Hub</h1>
                <p className="text-sm text-gray-500 mt-1">
                    Reward collection, impact stacks, and organizer achievements.
                </p>
            </div>

            {/* Impact stacks */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6">
                <h2 className="font-semibold text-gray-900 flex items-center gap-2 mb-4">
                    <BarChart3 size={18} className="text-indigo-600" /> Impact Stacks
                </h2>
                <div className="grid sm:grid-cols-4 gap-3 mb-5">
                    <Stat label="Total Waste" value={`${totalWaste.toFixed(1)} kg`} />
                    <Stat label="Total Events" value={`${totalEvents}`} />
                    <Stat label="Total Volunteers" value={`${totalVolunteers}`} />
                    <Stat label="CO₂ Offset" value={`${co2Offset} kg`} />
                </div>
                <div className="grid sm:grid-cols-3 gap-3 text-xs text-gray-500 mb-4">
                    <div className="bg-gray-50 rounded-lg p-3">Trees equivalent: <span className="font-semibold text-gray-700">{treesEq}</span></div>
                    <div className="bg-gray-50 rounded-lg p-3">Car trips offset: <span className="font-semibold text-gray-700">{carTripsOffset}</span></div>
                    <div className="bg-gray-50 rounded-lg p-3">Trust score: <span className="font-semibold text-gray-700">{Math.round(profile?.trustScore || 0)}/100</span></div>
                </div>
                <div className="flex items-end gap-2 overflow-x-auto pb-2">
                    {events.map((e) => {
                        const kg = e.wasteReports.reduce((x, r) => x + r.weightKg, 0);
                        const height = Math.max(16, Math.min(140, kg));
                        return (
                            <div key={e.id} className="text-center min-w-[56px]">
                                <div
                                    className="w-12 mx-auto rounded-t-md bg-gradient-to-t from-emerald-500 to-green-300"
                                    style={{ height }}
                                    title={`${e.title} • ${kg.toFixed(1)} kg • ${e._count.participants} volunteers`}
                                />
                                <p className="text-[10px] text-gray-500 mt-1 line-clamp-2">{e.title}</p>
                            </div>
                        );
                    })}
                    {events.length === 0 && <p className="text-sm text-gray-400">No events yet.</p>}
                </div>
            </div>

            {/* Organizer badges */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6">
                <h2 className="font-semibold text-gray-900 flex items-center gap-2 mb-4">
                    <Award size={18} className="text-amber-600" /> Organizer Badges
                </h2>
                <div className="grid sm:grid-cols-2 gap-3">
                    {ORGANIZER_BADGES.map((b) => {
                        const unlocked = earned.has(b.key);
                        let progress = 0;
                        if (b.key === "first_event") progress = Math.min((totalEvents / 1) * 100, 100);
                        if (b.key === "crowd_puller") progress = Math.min((Math.max(...events.map((e) => e._count.participants), 0) / 50) * 100, 100);
                        if (b.key === "consistent_organiser") progress = unlocked ? 100 : 33;
                        if (b.key === "high_impact") progress = Math.min((Math.max(...events.map((e) => e.wasteReports.reduce((x, r) => x + r.weightKg, 0)), 0) / 500) * 100, 100);
                        if (b.key === "trusted_host") progress = Math.min((((profile?.averageRating || 0) / 4.5) * 100), 100);
                        if (b.key === "community_hero") progress = Math.min((totalWaste / 1000) * 100, 100);
                        return (
                            <div key={b.key} className={`rounded-xl border p-4 ${unlocked ? "bg-green-50 border-green-200" : "bg-gray-50 border-gray-200"}`}>
                                <div className="flex items-center justify-between">
                                    <p className={`font-medium ${unlocked ? "text-green-800" : "text-gray-700"}`}>{b.label}</p>
                                    <span className="text-xs">{unlocked ? "Unlocked" : "Locked"}</span>
                                </div>
                                <p className="text-xs text-gray-500 mt-1">{b.desc}</p>
                                <div className="mt-2 w-full bg-white rounded-full h-2 border border-gray-100">
                                    <div className={`h-2 rounded-full ${unlocked ? "bg-green-500" : "bg-gray-400"}`} style={{ width: `${Math.max(0, Math.min(100, progress))}%` }} />
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Rewards */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6">
                <h2 className="font-semibold text-gray-900 flex items-center gap-2 mb-4">
                    <Gift size={18} className="text-purple-600" /> Reward Redemption
                </h2>
                <div className="grid sm:grid-cols-2 gap-3">
                    {rewards.map((r) => {
                        const locked = (user?.points || 0) < r.requiredPoints;
                        const redemption = redemptionMap.get(r.key);
                        return (
                            <div key={r.key} className="rounded-xl border border-gray-200 p-4">
                                <div className="flex items-center justify-between">
                                    <p className="font-medium text-gray-900">{r.name}</p>
                                    <span className="text-xs text-gray-500">{r.requiredPoints} pts</span>
                                </div>
                                <p className="text-xs text-gray-500 mt-1">{r.description}</p>
                                <div className="mt-3">
                                    {redemption ? (
                                        <span className="text-xs px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                                            {redemption.status}
                                        </span>
                                    ) : locked ? (
                                        <span className="text-xs px-2.5 py-1 rounded-full bg-gray-100 text-gray-500">Locked</span>
                                    ) : (
                                        <RedeemRewardButton rewardKey={r.key} />
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}

function Stat({ label, value }: { label: string; value: string }) {
    return (
        <div className="bg-gray-50 rounded-xl p-4">
            <p className="text-xs text-gray-500">{label}</p>
            <p className="text-lg font-semibold text-gray-900 mt-1">{value}</p>
        </div>
    );
}

