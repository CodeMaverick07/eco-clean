import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import { format } from "date-fns";
import { BADGE_DEFINITIONS } from "@/lib/gamification";
import {
    User,
    Award,
    CalendarDays,
    MapPin,
    Star,
    Clock,
    Leaf,
    TrendingUp,
    Weight,
    Trophy,
} from "lucide-react";
import ProfileForm from "./ProfileForm";

export default async function ProfilePage() {
    const session = await auth();
    if (!session?.user) redirect("/login");

    const userId = session.user.id;

    const [user, participations, leaderboard, wasteReports, pointsLogs, badgeProgress] =
        await Promise.all([
            prisma.user.findUnique({ where: { id: userId } }),
            prisma.eventParticipation.findMany({
                where: { userId },
                orderBy: { joinedAt: "desc" },
                include: {
                    event: {
                        select: {
                            id: true,
                            title: true,
                            date: true,
                            location: true,
                            status: true,
                        },
                    },
                },
            }),
            prisma.leaderboard.findUnique({ where: { userId } }),
            prisma.wasteReport.aggregate({
                where: { userId, isValid: true },
                _sum: { weightKg: true },
                _count: true,
            }),
            prisma.pointsLog.findMany({
                where: { userId },
                orderBy: { createdAt: "desc" },
                take: 5,
            }),
            prisma.userBadge.findMany({
                where: { userId },
                include: { badge: true },
                orderBy: [{ isEarned: "desc" }, { progress: "desc" }],
            }),
        ]);

    if (!user) redirect("/login");

    const totalWasteKg = wasteReports._sum.weightKg ?? 0;
    const validReports = wasteReports._count ?? 0;

    return (
        <div className="space-y-8">
            {/* ── Hero Header ── */}
            <div className="relative bg-gradient-to-br from-green-600 via-green-700 to-emerald-800 rounded-2xl p-8 overflow-hidden">
                {/* Decorative circles */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/4" />
                <div className="absolute bottom-0 left-0 w-40 h-40 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/4" />

                <div className="relative flex flex-col sm:flex-row items-start sm:items-center gap-6">
                    {user.image ? (
                        <img
                            src={user.image}
                            alt={user.name || ""}
                            className="h-24 w-24 rounded-2xl border-4 border-white/20 object-cover shadow-xl"
                        />
                    ) : (
                        <div className="h-24 w-24 rounded-2xl bg-white/15 border-4 border-white/20 flex items-center justify-center shadow-xl">
                            <User size={40} className="text-white/80" />
                        </div>
                    )}

                    <div className="flex-1">
                        <h1 className="text-2xl sm:text-3xl font-bold text-white">
                            {user.name || "Volunteer"}
                        </h1>
                        <p className="text-green-100 text-sm mt-1">{user.email}</p>
                        <div className="flex items-center gap-1.5 mt-2">
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-white/15 text-white backdrop-blur-sm">
                                <Leaf size={12} />
                                {user.role}
                            </span>
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-white/15 text-white backdrop-blur-sm">
                                Joined {format(new Date(user.createdAt), "MMM yyyy")}
                            </span>
                        </div>
                    </div>

                    <div className="text-right">
                        <p className="text-4xl font-extrabold text-white">
                            {user.points.toLocaleString()}
                        </p>
                        <p className="text-green-200 text-xs font-medium uppercase tracking-wider">
                            Total Points
                        </p>
                    </div>
                </div>
            </div>

            {/* ── Stats Grid ── */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <StatCard icon={<CalendarDays size={20} />} label="Events Joined" value={participations.length} color="blue" />
                <StatCard icon={<Weight size={20} />} label="Waste Collected" value={`${totalWasteKg.toFixed(1)} kg`} color="green" />
                <StatCard icon={<TrendingUp size={20} />} label="Valid Reports" value={validReports} color="amber" />
                <StatCard icon={<Trophy size={20} />} label="Rank" value={leaderboard?.rank ? `#${leaderboard.rank}` : "Unranked"} color="purple" />
            </div>

            {/* ── Two-column layout ── */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left column */}
                <div className="lg:col-span-2 space-y-8">
                    {/* Edit Profile */}
                    <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                        <h2 className="font-semibold text-gray-900 mb-5 flex items-center gap-2">
                            <User size={18} className="text-green-600" />
                            Edit Profile
                        </h2>
                        <ProfileForm user={user} />
                    </section>

                    {/* Participation History */}
                    <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                        <div className="flex items-center gap-2 mb-5">
                            <CalendarDays size={18} className="text-blue-500" />
                            <h2 className="font-semibold text-gray-900">Participation History</h2>
                            <span className="ml-auto text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
                                {participations.length} events
                            </span>
                        </div>

                        {participations.length === 0 ? (
                            <p className="text-sm text-gray-400 py-4 text-center">
                                No participation records yet. Browse events to get started!
                            </p>
                        ) : (
                            <div className="space-y-3">
                                {participations.map((p) => (
                                    <div key={p.id} className="flex items-center gap-4 p-3 rounded-xl bg-gray-50 hover:bg-green-50/50 transition-colors">
                                        <div className="h-10 w-10 rounded-lg bg-green-100 flex items-center justify-center text-green-600 shrink-0">
                                            <CalendarDays size={18} />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium text-gray-800 truncate">{p.event.title}</p>
                                            <p className="text-xs text-gray-400 flex items-center gap-1">
                                                <MapPin size={10} />
                                                {p.event.location}
                                            </p>
                                        </div>
                                        <div className="text-right shrink-0">
                                            <p className="text-xs text-gray-500 flex items-center gap-1">
                                                <Clock size={10} />
                                                {format(new Date(p.event.date), "MMM dd, yyyy")}
                                            </p>
                                            <StatusBadge status={p.event.status} />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>
                </div>

                {/* Right column */}
                <div className="space-y-8">
                    {/* Badges */}
                    <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                        <div className="flex items-center gap-2 mb-5">
                            <Award size={18} className="text-amber-500" />
                            <h2 className="font-semibold text-gray-900">Badges</h2>
                        </div>

                        {user.badges.length === 0 ? (
                            <div className="text-center py-6">
                                <div className="h-12 w-12 rounded-full bg-amber-50 flex items-center justify-center mx-auto mb-3">
                                    <Star size={20} className="text-amber-400" />
                                </div>
                                <p className="text-sm text-gray-400">No badges yet. Keep participating!</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 gap-3">
                                {user.badges.map((badgeKey, i) => {
                                    const badge = BADGE_DEFINITIONS[badgeKey];
                                    if (!badge) return (
                                        <span key={i} className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-gray-100 text-gray-600">
                                            <Star size={12} /> {badgeKey}
                                        </span>
                                    );
                                    return (
                                        <div key={i} className="group relative flex flex-col items-center gap-1 p-3 bg-gradient-to-br from-green-50 to-emerald-50 border border-green-100 rounded-xl hover:shadow-md transition-all text-center">
                                            <span className="text-2xl">{badge.emoji}</span>
                                            <span className="text-xs font-semibold text-gray-800 leading-tight">{badge.label}</span>
                                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-1.5 bg-gray-800 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-10">
                                                {badge.description}
                                                <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-gray-800" />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        {/* Locked/upcoming badges with progress */}
                        {badgeProgress.length > 0 && (
                            <div className="mt-5 pt-4 border-t border-gray-100">
                                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
                                    Upcoming Badge Progress
                                </h3>
                                <div className="space-y-2.5">
                                    {badgeProgress
                                        .filter((b) => !b.isEarned)
                                        .slice(0, 4)
                                        .map((b) => (
                                            <div key={b.id} className="rounded-lg border border-gray-200 p-2.5 bg-gray-50">
                                                <div className="flex items-center justify-between text-xs mb-1">
                                                    <span className="text-gray-700">{b.badge.name}</span>
                                                    <span className="text-gray-500">{Math.round(b.progress)}%</span>
                                                </div>
                                                <div className="w-full bg-gray-200 rounded-full h-1.5">
                                                    <div className="bg-gray-500 h-1.5 rounded-full" style={{ width: `${Math.max(0, Math.min(100, b.progress))}%` }} />
                                                </div>
                                            </div>
                                        ))}
                                </div>
                            </div>
                        )}
                    </section>

                    {/* Recent Activity */}
                    <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                        <div className="flex items-center gap-2 mb-5">
                            <TrendingUp size={18} className="text-green-600" />
                            <h2 className="font-semibold text-gray-900">Recent Activity</h2>
                        </div>

                        {pointsLogs.length === 0 ? (
                            <p className="text-sm text-gray-400 text-center py-4">No activity yet.</p>
                        ) : (
                            <div className="space-y-3">
                                {pointsLogs.map((log) => (
                                    <div key={log.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                                        <div className="min-w-0">
                                            <p className="text-sm text-gray-700 truncate">{log.reason}</p>
                                            <p className="text-xs text-gray-400">{format(new Date(log.createdAt), "MMM dd, yyyy")}</p>
                                        </div>
                                        <span className="text-sm font-bold text-green-600 shrink-0 ml-3">+{log.points}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>
                </div>
            </div>
        </div>
    );
}

/* ── Helper Components ── */

function StatCard({ icon, label, value, color }: {
    icon: React.ReactNode;
    label: string;
    value: string | number;
    color: "blue" | "green" | "amber" | "purple";
}) {
    const colorStyles = {
        blue: "bg-blue-50 text-blue-600 border-blue-100",
        green: "bg-green-50 text-green-600 border-green-100",
        amber: "bg-amber-50 text-amber-600 border-amber-100",
        purple: "bg-purple-50 text-purple-600 border-purple-100",
    };

    return (
        <div className={`rounded-2xl border p-4 ${colorStyles[color]} transition-all hover:shadow-sm`}>
            <div className="flex items-center gap-2 mb-2 opacity-80">{icon}</div>
            <p className="text-2xl font-bold">{value}</p>
            <p className="text-xs font-medium opacity-70 uppercase tracking-wider mt-0.5">{label}</p>
        </div>
    );
}

function StatusBadge({ status }: { status: string }) {
    const styles: Record<string, string> = {
        UPCOMING: "bg-blue-100 text-blue-700",
        ONGOING: "bg-amber-100 text-amber-700",
        COMPLETED: "bg-green-100 text-green-700",
    };
    return (
        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium capitalize mt-0.5 ${styles[status] || "bg-gray-100 text-gray-600"}`}>
            {status.toLowerCase()}
        </span>
    );
}
