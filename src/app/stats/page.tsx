import Link from "next/link";
import {
    Recycle,
    CalendarDays,
    Users,
    Leaf,
    TrendingUp,
    MapPin,
    ArrowRight,
    Globe,
} from "lucide-react";
import prisma from "@/lib/prisma";
import StatsClientSection from "./StatsClientSection";

export const metadata = {
    title: "Our Impact — EcoClean",
    description:
        "See the real-world environmental impact of EcoClean volunteers — total waste collected, CO2 saved, waste breakdown, and top events.",
};

async function getStatsData() {
    // ─── Overall totals ───
    const [wasteAgg, eventCount, volunteerCount] = await Promise.all([
        prisma.wasteReport.aggregate({
            _sum: { weightKg: true },
            where: { isValid: true },
        }),
        prisma.event.count(),
        prisma.user.count({ where: { role: "VOLUNTEER" } }),
    ]);

    const totalWasteKg = Math.round(wasteAgg._sum.weightKg ?? 0);
    const co2Saved = Math.round(totalWasteKg * 2.5);

    // ─── Waste type breakdown ───
    const allReports = await prisma.wasteReport.findMany({
        where: { isValid: true },
        select: { detectedWasteTypes: true, weightKg: true },
    });

    const wasteByType: Record<string, number> = {};
    for (const report of allReports) {
        const types = report.detectedWasteTypes;
        if (types.length === 0) {
            wasteByType["Other"] = (wasteByType["Other"] || 0) + report.weightKg;
        } else {
            const perType = report.weightKg / types.length;
            for (const t of types) {
                const label = normalizeWasteType(t);
                wasteByType[label] = (wasteByType[label] || 0) + perType;
            }
        }
    }

    const wasteBreakdown = Object.entries(wasteByType)
        .map(([name, value]) => ({ name, value: Math.round(value * 10) / 10 }))
        .sort((a, b) => b.value - a.value);

    // ─── Monthly waste (last 12 months) ───
    const now = new Date();
    const twelveMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 11, 1);

    const monthlyReports = await prisma.wasteReport.findMany({
        where: { isValid: true, createdAt: { gte: twelveMonthsAgo } },
        select: { createdAt: true, weightKg: true },
    });

    const monthlyData: Record<string, number> = {};
    for (let i = 0; i < 12; i++) {
        const d = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        monthlyData[key] = 0;
    }
    for (const r of monthlyReports) {
        const d = new Date(r.createdAt);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        if (key in monthlyData) monthlyData[key] += r.weightKg;
    }

    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const monthlyWaste = Object.entries(monthlyData).map(([ym, kg]) => {
        const [year, month] = ym.split("-");
        return { month: `${months[parseInt(month) - 1]} ${year.slice(2)}`, kg: Math.round(kg * 10) / 10 };
    });

    // ─── Top 5 events by impact ───
    const events = await prisma.event.findMany({
        select: {
            id: true,
            title: true,
            date: true,
            location: true,
            wasteReports: { where: { isValid: true }, select: { weightKg: true } },
            _count: { select: { participants: true } },
        },
        take: 50,
    });

    const topEvents = events
        .map((e) => ({
            id: e.id,
            title: e.title,
            date: e.date.toISOString(),
            location: e.location,
            wasteKg: Math.round(e.wasteReports.reduce((s, r) => s + r.weightKg, 0) * 10) / 10,
            volunteers: e._count.participants,
        }))
        .sort((a, b) => b.wasteKg - a.wasteKg)
        .slice(0, 5);

    // ─── Top 5 cities ───
    const allEvents = await prisma.event.findMany({
        select: {
            location: true,
            wasteReports: { where: { isValid: true }, select: { weightKg: true } },
            _count: { select: { participants: true } },
        },
    });

    const cityMap: Record<string, { events: number; wasteKg: number; volunteers: number }> = {};
    for (const e of allEvents) {
        const city = e.location.split(",").pop()?.trim() || e.location;
        if (!cityMap[city]) cityMap[city] = { events: 0, wasteKg: 0, volunteers: 0 };
        cityMap[city].events += 1;
        cityMap[city].wasteKg += e.wasteReports.reduce((s, r) => s + r.weightKg, 0);
        cityMap[city].volunteers += e._count.participants;
    }

    const topCities = Object.entries(cityMap)
        .map(([city, d]) => ({ city, events: d.events, wasteKg: Math.round(d.wasteKg * 10) / 10, volunteers: d.volunteers }))
        .sort((a, b) => b.wasteKg - a.wasteKg)
        .slice(0, 5);

    return { totalWasteKg, totalEvents: eventCount, totalVolunteers: volunteerCount, co2Saved, wasteBreakdown, monthlyWaste, topEvents, topCities };
}

function normalizeWasteType(raw: string): string {
    const lower = raw.toLowerCase();
    if (lower.includes("plastic")) return "Plastic";
    if (lower.includes("glass")) return "Glass";
    if (lower.includes("metal") || lower.includes("alumin")) return "Metal";
    if (lower.includes("paper") || lower.includes("cardboard")) return "Paper";
    if (lower.includes("organic") || lower.includes("food")) return "Organic";
    if (lower.includes("e-waste") || lower.includes("electronic")) return "E-Waste";
    if (lower.includes("textile") || lower.includes("cloth")) return "Textile";
    return "Other";
}

export default async function StatsPage() {
    const data = await getStatsData();

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Hero */}
            <section className="relative bg-gradient-to-br from-green-600 via-emerald-600 to-teal-600 text-white overflow-hidden">
                <div className="absolute inset-0">
                    <div className="absolute top-10 left-10 w-72 h-72 bg-white/5 rounded-full blur-3xl" />
                    <div className="absolute bottom-0 right-0 w-96 h-96 bg-white/5 rounded-full blur-3xl" />
                </div>

                <div className="relative container mx-auto max-w-6xl px-4 lg:px-8 py-20 md:py-28 text-center">
                    <div className="inline-flex items-center gap-2 bg-white/10 px-4 py-1.5 rounded-full text-sm font-medium mb-6 backdrop-blur-sm">
                        <TrendingUp size={16} />
                        Real-time Environmental Impact
                    </div>

                    <h1 className="text-4xl md:text-6xl font-extrabold mb-4 leading-tight">
                        Our Collective
                        <br />
                        <span className="text-green-200">Impact</span>
                    </h1>

                    <p className="text-green-100 text-lg max-w-2xl mx-auto mb-12">
                        Every cleanup event, every waste report, and every volunteer contributes
                        to a cleaner planet. Here&apos;s the impact we&apos;ve made together.
                    </p>

                    {/* Animated Counters */}
                    <StatsClientSection
                        totalWasteKg={data.totalWasteKg}
                        totalEvents={data.totalEvents}
                        totalVolunteers={data.totalVolunteers}
                        co2Saved={data.co2Saved}
                        wasteBreakdown={data.wasteBreakdown}
                        monthlyWaste={data.monthlyWaste}
                    />
                </div>
            </section>

            {/* Charts & Tables */}
            <div className="container mx-auto max-w-6xl px-4 lg:px-8 py-16 space-y-16">
                {/* Top 5 Events by Impact */}
                <section>
                    <div className="flex items-center gap-3 mb-6">
                        <div className="bg-amber-100 p-2.5 rounded-xl">
                            <CalendarDays size={22} className="text-amber-600" />
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold text-gray-900">Top Events by Impact</h2>
                            <p className="text-sm text-gray-500">Events that collected the most waste</p>
                        </div>
                    </div>

                    <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="bg-gray-50 text-left">
                                        <th className="px-6 py-4 font-semibold text-gray-600">#</th>
                                        <th className="px-6 py-4 font-semibold text-gray-600">Event</th>
                                        <th className="px-6 py-4 font-semibold text-gray-600">Location</th>
                                        <th className="px-6 py-4 font-semibold text-gray-600 text-right">Waste (kg)</th>
                                        <th className="px-6 py-4 font-semibold text-gray-600 text-right">Volunteers</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data.topEvents.length === 0 ? (
                                        <tr>
                                            <td colSpan={5} className="px-6 py-8 text-center text-gray-400">
                                                No event data yet
                                            </td>
                                        </tr>
                                    ) : (
                                        data.topEvents.map((event, i) => (
                                            <tr key={event.id} className="border-t border-gray-50 hover:bg-green-50/30 transition-colors">
                                                <td className="px-6 py-4 font-bold text-gray-400">{i + 1}</td>
                                                <td className="px-6 py-4">
                                                    <Link
                                                        href={`/events/${event.id}`}
                                                        className="font-medium text-gray-900 hover:text-green-600 transition-colors"
                                                    >
                                                        {event.title}
                                                    </Link>
                                                    <p className="text-xs text-gray-400 mt-0.5">
                                                        {new Date(event.date).toLocaleDateString("en-US", {
                                                            month: "short",
                                                            day: "numeric",
                                                            year: "numeric",
                                                        })}
                                                    </p>
                                                </td>
                                                <td className="px-6 py-4 text-gray-500">{event.location}</td>
                                                <td className="px-6 py-4 text-right font-semibold text-green-600">
                                                    {event.wasteKg}
                                                </td>
                                                <td className="px-6 py-4 text-right text-gray-600">{event.volunteers}</td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </section>

                {/* Top 5 Cities */}
                <section>
                    <div className="flex items-center gap-3 mb-6">
                        <div className="bg-blue-100 p-2.5 rounded-xl">
                            <Globe size={22} className="text-blue-600" />
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold text-gray-900">Top Cities by Cleanup Activity</h2>
                            <p className="text-sm text-gray-500">Cities with the most active cleanup communities</p>
                        </div>
                    </div>

                    <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
                        {data.topCities.length === 0 ? (
                            <p className="col-span-full text-center text-gray-400 py-8">
                                No city data yet
                            </p>
                        ) : (
                            data.topCities.map((city, i) => (
                                <div
                                    key={city.city}
                                    className="bg-white rounded-2xl border border-gray-100 p-5 hover:shadow-md transition-shadow"
                                >
                                    <div className="flex items-center gap-2 mb-3">
                                        <span className="text-2xl font-bold text-gray-200">
                                            #{i + 1}
                                        </span>
                                        <MapPin size={16} className="text-blue-500" />
                                    </div>
                                    <h3 className="font-bold text-gray-900 text-lg mb-3 truncate">
                                        {city.city}
                                    </h3>
                                    <div className="space-y-1.5 text-sm">
                                        <div className="flex justify-between">
                                            <span className="text-gray-500">Waste</span>
                                            <span className="font-semibold text-green-600">{city.wasteKg} kg</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-500">Events</span>
                                            <span className="font-medium text-gray-700">{city.events}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-500">Volunteers</span>
                                            <span className="font-medium text-gray-700">{city.volunteers}</span>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </section>

                {/* CTA */}
                <section className="text-center bg-gradient-to-r from-green-500 to-emerald-500 rounded-2xl p-12 text-white">
                    <h2 className="text-3xl font-extrabold mb-3">Every Piece of Waste Matters</h2>
                    <p className="text-green-100 mb-6 max-w-lg mx-auto">
                        Join the movement and help us reach new milestones. Sign up, participate in cleanups,
                        and track your personal impact.
                    </p>
                    <Link
                        href="/events"
                        className="inline-flex items-center gap-2 bg-white text-green-700 px-6 py-3 rounded-xl font-bold hover:bg-green-50 transition-colors shadow-lg"
                    >
                        Find Events Near You <ArrowRight size={18} />
                    </Link>
                </section>
            </div>
        </div>
    );
}
