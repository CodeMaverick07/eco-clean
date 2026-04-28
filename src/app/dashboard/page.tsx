import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import { format } from "date-fns";
import { BADGE_DEFINITIONS } from "@/lib/gamification";
import {
    Star,
    CalendarDays,
    Recycle,
    Trophy,
    MapPin,
    Clock,
    ArrowRight,
    Camera,
    CheckCircle2,
    XCircle,
    Zap,
    Award,
} from "lucide-react";
import Link from "next/link";
import ClaimCertificatePanel from "@/components/dashboard/ClaimCertificatePanel";

const BADGE_THRESHOLDS = [
    { name: "Seedling", points: 50, color: "bg-lime-100 text-lime-700" },
    { name: "Sapling", points: 150, color: "bg-green-100 text-green-700" },
    { name: "Tree", points: 300, color: "bg-emerald-100 text-emerald-700" },
    { name: "Forest", points: 500, color: "bg-teal-100 text-teal-700" },
    { name: "Earth Guardian", points: 1000, color: "bg-cyan-100 text-cyan-700" },
];

export default async function DashboardPage() {
    const session = await auth();
    if (!session?.user) redirect("/login");

    const userId = session.user.id;

    const [user, leaderboard, participations, recentReports, upcomingEvents, pointsLogs] =
        await Promise.all([
            prisma.user.findUnique({ where: { id: userId } }),
            prisma.leaderboard.findUnique({ where: { userId } }),
            prisma.eventParticipation.count({ where: { userId } }),
            prisma.wasteReport.findMany({
                where: { userId },
                orderBy: { createdAt: "desc" },
                take: 5,
                include: { event: { select: { title: true } } },
            }),
            prisma.eventParticipation.findMany({
                where: {
                    userId,
                    event: { date: { gte: new Date() }, status: "UPCOMING" },
                },
                orderBy: { event: { date: "asc" } },
                take: 3,
                include: {
                    event: {
                        select: { id: true, title: true, date: true, location: true },
                    },
                },
            }),
            prisma.pointsLog.findMany({
                where: { userId },
                orderBy: { createdAt: "desc" },
                take: 6,
            }),
        ]);

    const totalWaste = leaderboard?.totalWasteKg ?? 0;
    const totalPoints = user?.points ?? 0;
    const rank = leaderboard?.rank ?? 0;
    const userBadges = user?.badges ?? [];

    // Progress to next badge
    const currentBadgeIndex = BADGE_THRESHOLDS.findIndex(
        (b) => b.points > totalPoints
    );
    const nextBadge =
        currentBadgeIndex >= 0
            ? BADGE_THRESHOLDS[currentBadgeIndex]
            : BADGE_THRESHOLDS[BADGE_THRESHOLDS.length - 1];
    const prevThreshold =
        currentBadgeIndex > 0 ? BADGE_THRESHOLDS[currentBadgeIndex - 1].points : 0;
    const progressPercent =
        nextBadge.points > prevThreshold
            ? Math.min(
                ((totalPoints - prevThreshold) / (nextBadge.points - prevThreshold)) *
                100,
                100
            )
            : 100;

    return (
        <div className="space-y-8">
            {/* Welcome */}
            <div className="flex items-center gap-4">
                {user?.image ? (
                    <img
                        src={user.image}
                        alt={user.name || ""}
                        className="h-14 w-14 rounded-full border-2 border-green-200 object-cover"
                    />
                ) : (
                    <div className="h-14 w-14 rounded-full bg-green-100 flex items-center justify-center text-green-700 text-xl font-bold">
                        {user?.name?.[0] ?? "U"}
                    </div>
                )}
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">
                        Welcome back, {user?.name?.split(" ")[0]}! 👋
                    </h1>
                    <p className="text-gray-500 text-sm">
                        Here&apos;s what&apos;s happening with your EcoClean journey.
                    </p>
                </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard
                    icon={<Star size={22} className="text-amber-500" />}
                    label="Total Points"
                    value={totalPoints.toLocaleString()}
                    bg="bg-amber-50"
                />
                <StatCard
                    icon={<CalendarDays size={22} className="text-blue-500" />}
                    label="Events Attended"
                    value={participations.toString()}
                    bg="bg-blue-50"
                />
                <StatCard
                    icon={<Recycle size={22} className="text-green-500" />}
                    label="Waste Contributed"
                    value={`${totalWaste.toFixed(1)} kg`}
                    bg="bg-green-50"
                />
                <StatCard
                    icon={<Trophy size={22} className="text-purple-500" />}
                    label="Rank"
                    value={rank > 0 ? `#${rank}` : "—"}
                    bg="bg-purple-50"
                />
            </div>

            {/* Earned Badges */}
            {userBadges.length > 0 && (
                <div className="bg-white rounded-xl border border-gray-100 p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="font-semibold text-gray-900 flex items-center gap-2">
                            <Award size={18} className="text-amber-500" /> Earned Badges
                        </h2>
                        <Link
                            href="/dashboard/profile"
                            className="text-xs text-green-600 hover:text-green-700 font-medium"
                        >
                            View all →
                        </Link>
                    </div>
                    <div className="flex flex-wrap gap-3">
                        {userBadges.map((badgeKey) => {
                            const badge = BADGE_DEFINITIONS[badgeKey];
                            if (!badge) return null;
                            return (
                                <div
                                    key={badgeKey}
                                    className="group relative flex items-center gap-2 px-3 py-2 bg-gradient-to-br from-green-50 to-emerald-50 border border-green-100 rounded-xl hover:shadow-sm transition-all"
                                >
                                    <span className="text-xl">{badge.emoji}</span>
                                    <span className="text-sm font-medium text-gray-800">
                                        {badge.label}
                                    </span>
                                    {/* Tooltip */}
                                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-1.5 bg-gray-800 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-10">
                                        {badge.description}
                                        <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-gray-800" />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Progress towards next badge */}
            <div className="bg-white rounded-xl border border-gray-100 p-6">
                <div className="flex items-center justify-between mb-3">
                    <h2 className="text-sm font-semibold text-gray-700">
                        Progress to <span className={`px-2 py-0.5 rounded-full text-xs ${nextBadge.color}`}>{nextBadge.name}</span>
                    </h2>
                    <span className="text-xs text-gray-500">
                        {totalPoints} / {nextBadge.points} pts
                    </span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-3">
                    <div
                        className="bg-gradient-to-r from-green-400 to-emerald-500 h-3 rounded-full transition-all duration-500"
                        style={{ width: `${progressPercent}%` }}
                    />
                </div>
                <div className="flex gap-2 mt-3 flex-wrap">
                    {BADGE_THRESHOLDS.map((b) => (
                        <span
                            key={b.name}
                            className={`px-2 py-0.5 rounded-full text-xs font-medium ${totalPoints >= b.points
                                ? b.color
                                : "bg-gray-100 text-gray-400"
                                }`}
                        >
                            {b.name}
                        </span>
                    ))}
                </div>
            </div>

            {/* Three-column: Upcoming Events + Points Activity + Recent Reports */}
            <div className="grid lg:grid-cols-3 gap-6">
                {/* Upcoming Events */}
                <div className="bg-white rounded-xl border border-gray-100 p-6">
                    <div className="flex items-center justify-between mb-5">
                        <h2 className="font-semibold text-gray-900">Upcoming Events</h2>
                        <Link
                            href="/events"
                            className="text-xs text-green-600 hover:text-green-700 font-medium flex items-center gap-1"
                        >
                            View all <ArrowRight size={12} />
                        </Link>
                    </div>
                    {upcomingEvents.length === 0 ? (
                        <div className="text-center py-8 text-gray-400 text-sm">
                            <CalendarDays size={32} className="mx-auto mb-2 opacity-50" />
                            No upcoming events. Browse events to join one!
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {upcomingEvents.map((p) => (
                                <Link
                                    key={p.id}
                                    href={`/events/${p.event.id}`}
                                    className="flex items-center gap-3 p-3 rounded-lg border border-gray-50 hover:bg-green-50 transition-colors group"
                                >
                                    <div className="bg-green-100 text-green-700 p-2 rounded-lg group-hover:bg-green-200 transition-colors">
                                        <CalendarDays size={16} />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium text-gray-800 truncate">
                                            {p.event.title}
                                        </p>
                                        <p className="text-xs text-gray-500 mt-0.5">
                                            {format(new Date(p.event.date), "MMM dd")}
                                        </p>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    )}
                </div>

                {/* Points Activity Log */}
                <div className="bg-white rounded-xl border border-gray-100 p-6">
                    <div className="flex items-center justify-between mb-5">
                        <h2 className="font-semibold text-gray-900 flex items-center gap-2">
                            <Zap size={16} className="text-amber-500" /> Points Activity
                        </h2>
                    </div>
                    {pointsLogs.length === 0 ? (
                        <div className="text-center py-8 text-gray-400 text-sm">
                            <Zap size={32} className="mx-auto mb-2 opacity-50" />
                            No points activity yet. Submit waste reports to earn points!
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {pointsLogs.map((log) => (
                                <div
                                    key={log.id}
                                    className="flex items-center gap-3 p-3 rounded-lg border border-gray-50"
                                >
                                    <div className={`p-2 rounded-lg ${log.points > 0 ? "bg-green-100 text-green-600" : "bg-red-100 text-red-600"}`}>
                                        <Zap size={14} />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm text-gray-800 truncate">
                                            {log.reason}
                                        </p>
                                        <p className="text-xs text-gray-400 mt-0.5">
                                            {format(new Date(log.createdAt), "MMM dd, h:mm a")}
                                        </p>
                                    </div>
                                    <span className={`text-sm font-bold ${log.points > 0 ? "text-green-600" : "text-red-500"}`}>
                                        {log.points > 0 ? "+" : ""}{log.points} pts
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                    <ClaimCertificatePanel />
                </div>

                {/* Recent Waste Reports */}
                <div className="bg-white rounded-xl border border-gray-100 p-6">
                    <div className="flex items-center justify-between mb-5">
                        <h2 className="font-semibold text-gray-900">Recent Reports</h2>
                        <Link
                            href="/dashboard/upload"
                            className="text-xs text-green-600 hover:text-green-700 font-medium flex items-center gap-1"
                        >
                            Upload <ArrowRight size={12} />
                        </Link>
                    </div>
                    {recentReports.length === 0 ? (
                        <div className="text-center py-8 text-gray-400 text-sm">
                            <Camera size={32} className="mx-auto mb-2 opacity-50" />
                            No waste reports yet.
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {recentReports.map((r) => (
                                <div
                                    key={r.id}
                                    className="flex items-center gap-3 p-3 rounded-lg border border-gray-50"
                                >
                                    <div
                                        className={`p-2 rounded-lg ${r.isValid
                                            ? "bg-green-100 text-green-600"
                                            : "bg-yellow-100 text-yellow-600"
                                            }`}
                                    >
                                        {r.isValid ? (
                                            <CheckCircle2 size={16} />
                                        ) : (
                                            <XCircle size={16} />
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium text-gray-800 truncate">
                                            {r.event.title}
                                        </p>
                                        <p className="text-xs text-gray-500 mt-0.5">
                                            {r.weightKg} kg · {format(new Date(r.createdAt), "MMM dd")}
                                        </p>
                                    </div>
                                    <span
                                        className={`text-xs font-medium px-2 py-0.5 rounded-full ${r.isValid
                                            ? "bg-green-100 text-green-700"
                                            : "bg-yellow-100 text-yellow-700"
                                            }`}
                                    >
                                        {r.isValid ? "✓" : "⏳"}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

/* ── Sub-component ── */

function StatCard({
    icon,
    label,
    value,
    bg,
}: {
    icon: React.ReactNode;
    label: string;
    value: string;
    bg: string;
}) {
    return (
        <div className="bg-white rounded-xl border border-gray-100 p-5 flex items-center gap-4">
            <div className={`p-3 rounded-xl ${bg}`}>{icon}</div>
            <div>
                <p className="text-2xl font-bold text-gray-900">{value}</p>
                <p className="text-xs text-gray-500">{label}</p>
            </div>
        </div>
    );
}
