"use client";

import { useMemo, useState } from "react";
import { addDays, addMonths, addYears, isAfter } from "date-fns";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CalendarDays, Leaf, MapPin, Recycle, Star, TrendingUp, Users } from "lucide-react";
import Link from "next/link";

type ImpactItem = {
    participationId: string;
    eventId: string;
    title: string;
    date: string;
    location: string;
    joinedAt: string;
    wasteKg: number;
    impactScore: number;
    reliabilityScore: number;
    reliabilityContribution: number;
    wasteTypeBreakdown: { name: string; kg: number }[];
    beforeImages: { id: string; imageUrl: string; caption: string | null }[];
    afterImages: { id: string; imageUrl: string; caption: string | null }[];
};

const PERIODS = [
    { key: "week", label: "This Week" },
    { key: "month", label: "This Month" },
    { key: "year", label: "This Year" },
    { key: "all", label: "All Time" },
] as const;

export default function ImpactStatsClient({ data }: { data: ImpactItem[] }) {
    const [period, setPeriod] = useState<(typeof PERIODS)[number]["key"]>("month");
    const [expandedEventId, setExpandedEventId] = useState<string | null>(null);

    const filtered = useMemo(() => {
        if (period === "all") return data;
        const now = new Date();
        const cutoff =
            period === "week"
                ? addDays(now, -7)
                : period === "month"
                    ? addMonths(now, -1)
                    : addYears(now, -1);
        return data.filter((item) => isAfter(new Date(item.date), cutoff));
    }, [data, period]);

    const summary = useMemo(() => {
        const totalEvents = filtered.length;
        const totalWaste = filtered.reduce((sum, item) => sum + item.wasteKg, 0);
        const totalImpactScore = Math.round(totalWaste * 10 + totalEvents * 50);
        return {
            totalEvents,
            totalWaste: Math.round(totalWaste * 100) / 100,
            totalImpactScore,
        };
    }, [filtered]);

    const chartData = filtered.map((item) => ({
        event: item.title.length > 18 ? `${item.title.slice(0, 18)}...` : item.title,
        wasteKg: item.wasteKg,
    }));

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-gray-900">Impact Stats</h1>
                <p className="text-sm text-gray-500 mt-1">
                    Track your waste contribution, impact score, and event-wise outcomes.
                </p>
            </div>

            <div className="bg-white rounded-xl border border-gray-100 p-4 flex flex-wrap gap-2">
                {PERIODS.map((p) => (
                    <button
                        key={p.key}
                        onClick={() => setPeriod(p.key)}
                        className={`px-4 py-2 rounded-lg text-sm font-medium ${period === p.key ? "bg-green-100 text-green-700" : "bg-gray-50 text-gray-600 hover:bg-gray-100"
                            }`}
                    >
                        {p.label}
                    </button>
                ))}
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
                <SummaryCard
                    icon={<Users size={18} className="text-indigo-600" />}
                    label="Total Events Participated"
                    value={summary.totalEvents.toString()}
                />
                <SummaryCard
                    icon={<Recycle size={18} className="text-green-600" />}
                    label="Total Waste Collected"
                    value={`${summary.totalWaste.toFixed(1)} kg`}
                />
                <SummaryCard
                    icon={<Leaf size={18} className="text-emerald-600" />}
                    label="Total Impact Score"
                    value={summary.totalImpactScore.toLocaleString()}
                />
            </div>

            <div className="bg-white rounded-xl border border-gray-100 p-4">
                <h2 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <TrendingUp size={16} className="text-green-600" />
                    Waste Collected per Event
                </h2>
                <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="event" fontSize={11} />
                            <YAxis fontSize={11} />
                            <Tooltip />
                            <Bar dataKey="wasteKg" fill="#16a34a" radius={[6, 6, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            <div className="space-y-4">
                {filtered.map((item) => (
                    <div key={item.participationId} className="bg-white rounded-xl border border-gray-100 p-5">
                        <div className="flex items-start justify-between gap-3 flex-wrap">
                            <div>
                                <h3 className="font-semibold text-gray-900">{item.title}</h3>
                                <div className="text-sm text-gray-500 mt-1 flex flex-wrap gap-3">
                                    <span className="inline-flex items-center gap-1">
                                        <CalendarDays size={13} /> {new Date(item.date).toLocaleDateString()}
                                    </span>
                                    <span className="inline-flex items-center gap-1">
                                        <MapPin size={13} /> {item.location}
                                    </span>
                                </div>
                                <div className="mt-2 text-sm text-gray-700">
                                    Waste collected: <span className="font-semibold">{item.wasteKg.toFixed(1)} kg</span>
                                </div>
                            </div>
                            <div className="text-right">
                                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-green-100 text-green-700 text-xs font-semibold">
                                    <Star size={12} />
                                    Impact Score: {item.impactScore}
                                </span>
                                <div className="mt-2">
                                    <button
                                        onClick={() =>
                                            setExpandedEventId((prev) =>
                                                prev === item.eventId ? null : item.eventId
                                            )
                                        }
                                        className="px-3 py-1.5 rounded-lg text-xs font-medium bg-gray-100 text-gray-700 hover:bg-gray-200"
                                    >
                                        View Details
                                    </button>
                                </div>
                            </div>
                        </div>

                        {expandedEventId === item.eventId && (
                            <div className="mt-4 pt-4 border-t border-gray-100 space-y-4">
                                <div className="grid md:grid-cols-2 gap-4">
                                    <ImageColumn title="Before" images={item.beforeImages} />
                                    <ImageColumn title="After" images={item.afterImages} />
                                </div>

                                <div className="grid md:grid-cols-3 gap-3">
                                    <DetailPill label="Kg Collected" value={`${item.wasteKg.toFixed(1)} kg`} />
                                    <DetailPill label="Impact Score" value={item.impactScore.toString()} />
                                    <DetailPill
                                        label="Reliability Contribution"
                                        value={`${item.reliabilityContribution.toFixed(1)} (${item.reliabilityScore.toFixed(0)}%)`}
                                    />
                                </div>

                                <div>
                                    <h4 className="text-sm font-semibold text-gray-800 mb-2">
                                        Waste Type Breakdown
                                    </h4>
                                    {item.wasteTypeBreakdown.length === 0 ? (
                                        <p className="text-sm text-gray-500">No validated waste report data.</p>
                                    ) : (
                                        <div className="space-y-2">
                                            {item.wasteTypeBreakdown.map((w) => (
                                                <div key={w.name}>
                                                    <div className="flex justify-between text-xs text-gray-600 mb-1">
                                                        <span>{w.name}</span>
                                                        <span>{w.kg.toFixed(1)} kg</span>
                                                    </div>
                                                    <div className="h-2 rounded-full bg-gray-100">
                                                        <div
                                                            className="h-2 rounded-full bg-emerald-500"
                                                            style={{
                                                                width: `${Math.min(100, (w.kg / Math.max(item.wasteKg, 1)) * 100)}%`,
                                                            }}
                                                        />
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <Link
                                    href={`/events/${item.eventId}`}
                                    className="inline-flex items-center gap-1 text-sm text-green-700 hover:text-green-800"
                                >
                                    Open Event Page
                                </Link>
                            </div>
                        )}
                    </div>
                ))}

                {filtered.length === 0 && (
                    <div className="bg-white rounded-xl border border-gray-100 p-10 text-center text-gray-500 text-sm">
                        No participation data found for this period.
                    </div>
                )}
            </div>
        </div>
    );
}

function SummaryCard({
    icon,
    label,
    value,
}: {
    icon: React.ReactNode;
    label: string;
    value: string;
}) {
    return (
        <div className="bg-white rounded-xl border border-gray-100 p-4">
            <div className="inline-flex p-2 rounded-lg bg-gray-50 mb-2">{icon}</div>
            <p className="text-2xl font-bold text-gray-900">{value}</p>
            <p className="text-xs text-gray-500 mt-1">{label}</p>
        </div>
    );
}

function ImageColumn({
    title,
    images,
}: {
    title: string;
    images: { id: string; imageUrl: string; caption: string | null }[];
}) {
    return (
        <div className="rounded-xl border border-gray-200 p-3">
            <h4 className="text-sm font-semibold text-gray-800 mb-2">{title} Images</h4>
            {images.length === 0 ? (
                <p className="text-xs text-gray-500">No approved {title.toLowerCase()} images.</p>
            ) : (
                <div className="grid grid-cols-2 gap-2">
                    {images.map((img) => (
                        <div key={img.id} className="rounded-lg overflow-hidden border border-gray-100">
                            <img src={img.imageUrl} alt={img.caption || title} className="h-28 w-full object-cover" />
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

function DetailPill({ label, value }: { label: string; value: string }) {
    return (
        <div className="rounded-lg border border-gray-200 p-3 bg-gray-50">
            <p className="text-xs text-gray-500">{label}</p>
            <p className="text-sm font-semibold text-gray-900 mt-0.5">{value}</p>
        </div>
    );
}

