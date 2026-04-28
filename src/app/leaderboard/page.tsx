import prisma from "@/lib/prisma";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { getImpactTiers, getNextTier, getTierForPoints } from "@/lib/tiers";
import {
    Trophy,
    Medal,
    Flame,
    Users,
    Recycle,
    Star,
    ArrowLeft,
    CalendarDays,
    TrendingUp,
} from "lucide-react";

interface SearchParams {
    period?: string;
    city?: string;
    eventId?: string;
}

export default async function LeaderboardPage({
    searchParams,
}: {
    searchParams: SearchParams;
}) {
    const session = await auth();
    const currentUserId = session?.user?.id;
    const period = searchParams.period || "all";
    const city = searchParams.city || "";
    const eventId = searchParams.eventId || "";
    const tiers = await getImpactTiers();

    // Build date filter
    let dateFilter: { gte?: Date } = {};
    const now = new Date();
    if (period === "week") {
        const weekAgo = new Date(now);
        weekAgo.setDate(weekAgo.getDate() - 7);
        dateFilter = { gte: weekAgo };
    } else if (period === "month") {
        const monthAgo = new Date(now);
        monthAgo.setMonth(monthAgo.getMonth() - 1);
        dateFilter = { gte: monthAgo };
    } else if (period === "event") {
        // no date filter for per-event mode
        dateFilter = {};
    }

    const baseEventWhere: any = {};
    if (city) {
        baseEventWhere.location = { contains: city, mode: "insensitive" };
    }
    if (eventId) {
        baseEventWhere.id = eventId;
    }

    let leaderboardData: any[] = [];

    if (period === "all" && !city && !eventId) {
        // Use the precomputed Leaderboard table
        leaderboardData = await prisma.leaderboard.findMany({
            orderBy: { rank: "asc" },
            take: 100,
            include: {
                user: {
                    select: { id: true, name: true, image: true, badges: true, points: true },
                },
            },
        });
    } else {
        // Compute from waste reports within the period
        const reports = await prisma.wasteReport.groupBy({
            by: ["userId"],
            where: {
                isValid: true,
                createdAt: dateFilter,
                ...(Object.keys(baseEventWhere).length
                    ? { event: baseEventWhere }
                    : {}),
            },
            _sum: { weightKg: true },
            _count: true,
        });

        const userIds = reports.map((r) => r.userId);
        const users = await prisma.user.findMany({
            where: { id: { in: userIds } },
            select: { id: true, name: true, image: true, badges: true, points: true, reliabilityScore: true },
        });

        const eventsMap = new Map<string, number>();
        const participations = await prisma.eventParticipation.groupBy({
            by: ["userId"],
            where: {
                userId: { in: userIds },
                joinedAt: dateFilter,
                ...(Object.keys(baseEventWhere).length ? { event: baseEventWhere } : {}),
            },
            _count: true,
        });
        participations.forEach((p) => eventsMap.set(p.userId, p._count));

        const combined = reports
            .map((r) => {
                const user = users.find((u) => u.id === r.userId);
                return {
                    user,
                    totalPoints: (r._sum.weightKg ?? 0) * 10 + r._count * 50,
                    totalWasteKg: r._sum.weightKg ?? 0,
                    totalEventsAttended: eventsMap.get(r.userId) || 0,
                };
            })
            .filter((e) => e.user)
            .sort((a, b) => b.totalPoints - a.totalPoints);

        leaderboardData = combined.map((entry, i) => ({
            rank: i + 1,
            user: entry.user!,
            totalPoints: Math.round(entry.totalPoints),
            totalWasteKg: entry.totalWasteKg,
            totalEventsAttended: entry.totalEventsAttended,
        }));
    }

    // Rising star indicator: rank movement based on this week vs previous week
    const startThisWeek = new Date(now);
    startThisWeek.setDate(startThisWeek.getDate() - 7);
    const startPrevWeek = new Date(now);
    startPrevWeek.setDate(startPrevWeek.getDate() - 14);

    const [thisWeek, prevWeek] = await Promise.all([
        prisma.wasteReport.groupBy({
            by: ["userId"],
            where: { isValid: true, createdAt: { gte: startThisWeek } },
            _sum: { weightKg: true },
            _count: true,
        }),
        prisma.wasteReport.groupBy({
            by: ["userId"],
            where: { isValid: true, createdAt: { gte: startPrevWeek, lt: startThisWeek } },
            _sum: { weightKg: true },
            _count: true,
        }),
    ]);

    const weekPoints = new Map<string, number>();
    thisWeek.forEach((r) =>
        weekPoints.set(r.userId, (r._sum.weightKg ?? 0) * 10 + r._count * 50)
    );
    const prevPoints = new Map<string, number>();
    prevWeek.forEach((r) =>
        prevPoints.set(r.userId, (r._sum.weightKg ?? 0) * 10 + r._count * 50)
    );
    const risingStars = new Set<string>();
    for (const [uid, cur] of Array.from(weekPoints.entries())) {
        const prev = prevPoints.get(uid) ?? 0;
        if (cur - prev >= 100) risingStars.add(uid);
    }

    // Current user rank even if outside top list
    let currentUserRank: any = null;
    if (currentUserId && !leaderboardData.some((e: any) => e.user?.id === currentUserId)) {
        const all = await prisma.leaderboard.findUnique({
            where: { userId: currentUserId },
            include: { user: { select: { id: true, name: true, image: true, badges: true, points: true } } },
        });
        if (all) currentUserRank = all;
    }

    const eventsForFilter = await prisma.event.findMany({
        where: city ? { location: { contains: city, mode: "insensitive" } } : {},
        select: { id: true, title: true, location: true },
        orderBy: { date: "desc" },
        take: 200,
    });

    const tabs = [
        { value: "all", label: "All Time" },
        { value: "month", label: "This Month" },
        { value: "week", label: "This Week" },
        { value: "event", label: "Per Event" },
    ];

    const top3 = leaderboardData.slice(0, 3);
    const rest = leaderboardData.slice(3);

    return (
        <div className="min-h-screen bg-gray-50">
            <div className="container mx-auto max-w-5xl px-4 lg:px-8 py-10">
                {/* Header */}
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-extrabold text-gray-900 flex items-center justify-center gap-2">
                        <Trophy size={28} className="text-amber-500" /> Leaderboard
                    </h1>
                    <p className="text-gray-500 mt-1">
                        Top volunteers making the biggest impact.
                    </p>
                </div>

                {/* Period Tabs */}
                <div className="flex justify-center gap-2 mb-8">
                    {tabs.map((tab) => (
                        <Link
                            key={tab.value}
                            href={`/leaderboard?period=${tab.value}${city ? `&city=${encodeURIComponent(city)}` : ""}${eventId ? `&eventId=${eventId}` : ""}`}
                            className={`px-5 py-2 rounded-lg text-sm font-medium transition-colors ${period === tab.value
                                    ? "bg-green-100 text-green-700"
                                    : "text-gray-500 hover:bg-gray-100"
                                }`}
                        >
                            {tab.label}
                        </Link>
                    ))}
                </div>

                {/* Filters */}
                <div className="bg-white rounded-xl border border-gray-100 p-4 mb-8 grid sm:grid-cols-3 gap-3">
                    <div>
                        <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                            Region / City
                        </label>
                        <input
                            defaultValue={city}
                            form="leaderboard-filter-form"
                            name="city"
                            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                            placeholder="e.g. Mumbai"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                            Event
                        </label>
                        <select
                            defaultValue={eventId}
                            form="leaderboard-filter-form"
                            name="eventId"
                            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white"
                        >
                            <option value="">All events</option>
                            {eventsForFilter.map((e) => (
                                <option key={e.id} value={e.id}>
                                    {e.title} ({e.location})
                                </option>
                            ))}
                        </select>
                    </div>
                    <form id="leaderboard-filter-form" action="/leaderboard" className="flex items-end">
                        <input type="hidden" name="period" value={period} />
                        <button className="w-full px-4 py-2 rounded-lg text-sm font-medium bg-gray-900 text-white hover:bg-black">
                            Apply filters
                        </button>
                    </form>
                </div>

                {/* Podium - Top 3 */}
                {top3.length > 0 && (
                    <div className="flex items-end justify-center gap-4 mb-10">
                        {/* 2nd Place */}
                        {top3.length >= 2 && (
                            <PodiumCard
                                rank={2}
                                user={top3[1].user}
                                points={
                                    "totalPoints" in top3[1]
                                        ? top3[1].totalPoints
                                        : (top3[1] as any).user?.points ?? 0
                                }
                                events={
                                    "totalEventsAttended" in top3[1]
                                        ? top3[1].totalEventsAttended
                                        : 0
                                }
                                color="from-gray-300 to-gray-400"
                                height="h-36"
                                medal="🥈"
                            />
                        )}
                        {/* 1st Place */}
                        <PodiumCard
                            rank={1}
                            user={top3[0].user}
                            points={
                                "totalPoints" in top3[0]
                                    ? top3[0].totalPoints
                                    : (top3[0] as any).user?.points ?? 0
                            }
                            events={
                                "totalEventsAttended" in top3[0]
                                    ? top3[0].totalEventsAttended
                                    : 0
                            }
                            color="from-amber-400 to-yellow-500"
                            height="h-44"
                            medal="🥇"
                        />
                        {/* 3rd Place */}
                        {top3.length >= 3 && (
                            <PodiumCard
                                rank={3}
                                user={top3[2].user}
                                points={
                                    "totalPoints" in top3[2]
                                        ? top3[2].totalPoints
                                        : (top3[2] as any).user?.points ?? 0
                                }
                                events={
                                    "totalEventsAttended" in top3[2]
                                        ? top3[2].totalEventsAttended
                                        : 0
                                }
                                color="from-orange-300 to-amber-400"
                                height="h-28"
                                medal="🥉"
                            />
                        )}
                    </div>
                )}

                {/* Full Table */}
                <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
                    <table className="w-full">
                        <thead>
                            <tr className="border-b border-gray-100 text-xs text-gray-500 uppercase tracking-wider">
                                <th className="text-left px-6 py-4 font-medium">Rank</th>
                                <th className="text-left px-6 py-4 font-medium">Volunteer</th>
                                <th className="text-right px-6 py-4 font-medium">Points</th>
                                <th className="text-right px-6 py-4 font-medium hidden sm:table-cell">
                                    Waste (kg)
                                </th>
                                <th className="text-right px-6 py-4 font-medium hidden md:table-cell">
                                    Events
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {leaderboardData.map((entry: any, index: number) => {
                                const rank =
                                    "rank" in entry ? entry.rank : index + 1;
                                const user = entry.user;
                                const points =
                                    entry.totalPoints ?? user?.points ?? 0;
                                const wasteKg = entry.totalWasteKg ?? 0;
                                const events = entry.totalEventsAttended ?? 0;

                                const tier = getTierForPoints(points, tiers);
                                const nextTier = getNextTier(points, tiers);
                                const pct = nextTier
                                    ? Math.min((points / nextTier.minPoints) * 100, 100)
                                    : 100;
                                const isCurrentUser = user?.id === currentUserId;
                                return (
                                    <tr
                                        key={user?.id || index}
                                        className={`border-b border-gray-50 hover:bg-green-50/50 transition-colors ${isCurrentUser ? "bg-indigo-50/60" : ""}`}
                                    >
                                        <td className="px-6 py-4">
                                            <span
                                                className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold ${rank === 1
                                                        ? "bg-amber-100 text-amber-700"
                                                        : rank === 2
                                                            ? "bg-gray-100 text-gray-600"
                                                            : rank === 3
                                                                ? "bg-orange-100 text-orange-600"
                                                                : "text-gray-500"
                                                    }`}
                                            >
                                                {rank}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                {user?.image ? (
                                                    <img
                                                        src={user.image}
                                                        alt=""
                                                        className="h-9 w-9 rounded-full object-cover"
                                                    />
                                                ) : (
                                                    <div className="h-9 w-9 rounded-full bg-green-100 flex items-center justify-center text-green-700 text-sm font-bold">
                                                        {user?.name?.[0] ?? "?"}
                                                    </div>
                                                )}
                                                <div>
                                                    <span className="font-medium text-gray-800">
                                                        {user?.name ?? "Anonymous"}
                                                    </span>
                                                    <div className="flex flex-wrap gap-1.5 mt-1">
                                                        <span
                                                            className="text-[10px] px-2 py-0.5 rounded-full text-white"
                                                            style={{ backgroundColor: tier.color || "#16a34a" }}
                                                        >
                                                            {tier.icon || "🏅"} {tier.name}
                                                        </span>
                                                        {risingStars.has(user?.id) && (
                                                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">
                                                                <TrendingUp size={10} className="inline mr-1" />
                                                                Rising star
                                                            </span>
                                                        )}
                                                        {(user?.badges || []).slice(0, 3).map((b: string) => (
                                                            <span key={b} className="text-[10px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                                                                {b}
                                                            </span>
                                                        ))}
                                                    </div>
                                                    {nextTier && (
                                                        <div className="mt-1.5 w-36 bg-gray-100 rounded-full h-1.5">
                                                            <div className="bg-indigo-500 h-1.5 rounded-full" style={{ width: `${pct}%` }} />
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <span className="font-semibold text-green-700">
                                                {points.toLocaleString()}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right text-gray-600 hidden sm:table-cell">
                                            {typeof wasteKg === "number"
                                                ? wasteKg.toFixed(1)
                                                : "0.0"}
                                        </td>
                                        <td className="px-6 py-4 text-right text-gray-600 hidden md:table-cell">
                                            {events}
                                        </td>
                                    </tr>
                                );
                            })}
                            {currentUserRank && (
                                <tr className="bg-indigo-50/60">
                                    <td className="px-6 py-4">
                                        <span className="inline-flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold bg-indigo-100 text-indigo-700">
                                            {currentUserRank.rank}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 font-medium text-indigo-800">
                                        {currentUserRank.user?.name || "You"} (You)
                                    </td>
                                    <td className="px-6 py-4 text-right font-semibold text-indigo-700">
                                        {currentUserRank.totalPoints.toLocaleString()}
                                    </td>
                                    <td className="px-6 py-4 text-right text-indigo-700 hidden sm:table-cell">
                                        {currentUserRank.totalWasteKg.toFixed(1)}
                                    </td>
                                    <td className="px-6 py-4 text-right text-indigo-700 hidden md:table-cell">
                                        {currentUserRank.totalEventsAttended}
                                    </td>
                                </tr>
                            )}
                            {leaderboardData.length === 0 && (
                                <tr>
                                    <td colSpan={5} className="text-center py-12 text-gray-400">
                                        <Users size={32} className="mx-auto mb-2 opacity-50" />
                                        No data for this period yet.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

function PodiumCard({
    rank,
    user,
    points,
    events,
    color,
    height,
    medal,
}: {
    rank: number;
    user: any;
    points: number;
    events: number;
    color: string;
    height: string;
    medal: string;
}) {
    return (
        <div className="flex flex-col items-center w-32 sm:w-40">
            {/* Avatar */}
            <div className="relative mb-3">
                {user?.image ? (
                    <img
                        src={user.image}
                        alt=""
                        className={`rounded-full border-4 object-cover ${rank === 1
                                ? "h-20 w-20 border-amber-400"
                                : "h-16 w-16 border-gray-300"
                            }`}
                    />
                ) : (
                    <div
                        className={`rounded-full flex items-center justify-center bg-green-100 text-green-700 font-bold ${rank === 1 ? "h-20 w-20 text-2xl" : "h-16 w-16 text-xl"
                            }`}
                    >
                        {user?.name?.[0] ?? "?"}
                    </div>
                )}
                <span className="absolute -top-1 -right-1 text-2xl">{medal}</span>
            </div>

            <p className="font-bold text-gray-800 text-sm text-center truncate w-full">
                {user?.name ?? "Anonymous"}
            </p>
            <p className="text-green-600 font-semibold text-sm">
                {points.toLocaleString()} pts
            </p>
            <p className="text-gray-400 text-xs">{events} events</p>

            {/* Podium bar */}
            <div
                className={`w-full ${height} bg-gradient-to-t ${color} rounded-t-xl mt-2 flex items-center justify-center`}
            >
                <span className="text-white text-2xl font-extrabold">#{rank}</span>
            </div>
        </div>
    );
}
