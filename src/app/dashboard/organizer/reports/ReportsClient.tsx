"use client";

import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { Download, Filter, Search, AlertTriangle, CheckCircle2 } from "lucide-react";
import jsPDF from "jspdf";

type Report = {
    id: string;
    createdAt: string;
    imageUrl: string;
    event: { id: string; title: string; date: string; location: string };
    wasteTypes: string[];
    estimatedWeightKg: number | null;
    confidence: Record<string, number> | null;
    impactScore: number | null;
    summary: string | null;
    needsReview: boolean;
};

export default function ReportsClient({
    initialReports,
    events,
}: {
    initialReports: Report[];
    events: { id: string; title: string }[];
}) {
    const [reports] = useState<Report[]>(initialReports);
    const [q, setQ] = useState("");
    const [eventId, setEventId] = useState("");
    const [from, setFrom] = useState("");
    const [to, setTo] = useState("");
    const [waste, setWaste] = useState("");

    useEffect(() => {
        // mark visited for unread tracking
        fetch("/api/organizer/reports/mark-visited", { method: "POST" }).catch(() => {});
    }, []);

    const wasteOptions = useMemo(() => {
        const set = new Set<string>();
        reports.forEach((r) => r.wasteTypes.forEach((t) => set.add(t)));
        return Array.from(set).sort();
    }, [reports]);

    const filtered = useMemo(() => {
        return reports.filter((r) => {
            if (eventId && r.event.id !== eventId) return false;
            if (q) {
                const s = `${r.event.title} ${r.event.location} ${r.summary || ""}`.toLowerCase();
                if (!s.includes(q.toLowerCase())) return false;
            }
            if (waste && !r.wasteTypes.map((t) => t.toLowerCase()).includes(waste.toLowerCase())) return false;
            const created = new Date(r.createdAt).getTime();
            if (from) {
                const f = new Date(from).getTime();
                if (created < f) return false;
            }
            if (to) {
                const t = new Date(to);
                t.setHours(23, 59, 59, 999);
                if (created > t.getTime()) return false;
            }
            return true;
        });
    }, [reports, eventId, q, from, to, waste]);

    function downloadPdf(r: Report) {
        const doc = new jsPDF({ unit: "mm", format: "a4" });
        doc.setFont("helvetica", "bold");
        doc.setFontSize(16);
        doc.text("EcoClean — Statistical Report", 14, 18);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(11);
        doc.text(`Event: ${r.event.title}`, 14, 30);
        doc.text(`Location: ${r.event.location}`, 14, 37);
        doc.text(`Report time: ${format(new Date(r.createdAt), "PPpp")}`, 14, 44);

        doc.setFont("helvetica", "bold");
        doc.text("Detected waste types:", 14, 58);
        doc.setFont("helvetica", "normal");
        doc.text(r.wasteTypes.length ? r.wasteTypes.join(", ") : "None", 14, 65);

        if (r.estimatedWeightKg != null) {
            doc.text(`Estimated weight: ${r.estimatedWeightKg.toFixed(2)} kg`, 14, 75);
        }
        if (r.impactScore != null) {
            doc.text(`Impact score: ${r.impactScore.toFixed(1)}`, 14, 82);
        }

        if (r.confidence) {
            doc.setFont("helvetica", "bold");
            doc.text("Confidence:", 14, 94);
            doc.setFont("helvetica", "normal");
            const lines = Object.entries(r.confidence)
                .slice(0, 10)
                .map(([k, v]) => `${k}: ${(v * 100).toFixed(0)}%`);
            doc.text(lines.join("   "), 14, 101);
        }

        if (r.summary) {
            doc.setFont("helvetica", "bold");
            doc.text("Summary:", 14, 116);
            doc.setFont("helvetica", "normal");
            const wrapped = doc.splitTextToSize(r.summary, 180);
            doc.text(wrapped, 14, 123);
        }

        doc.save(`EcoClean_Report_${r.event.title.replace(/\\s+/g, "_")}_${r.id}.pdf`);
    }

    return (
        <div className="space-y-5">
            {/* Filters */}
            <div className="bg-white rounded-2xl border border-gray-100 p-4">
                <div className="grid md:grid-cols-4 gap-3">
                    <div className="md:col-span-2">
                        <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Search
                        </label>
                        <div className="relative mt-1">
                            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                            <input
                                value={q}
                                onChange={(e) => setQ(e.target.value)}
                                className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-gray-200 text-sm"
                                placeholder="Event name, location, summary…"
                            />
                        </div>
                    </div>
                    <div>
                        <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Event
                        </label>
                        <select
                            value={eventId}
                            onChange={(e) => setEventId(e.target.value)}
                            className="w-full mt-1 px-3 py-2.5 rounded-lg border border-gray-200 text-sm bg-white"
                        >
                            <option value="">All events</option>
                            {events.map((e) => (
                                <option key={e.id} value={e.id}>
                                    {e.title}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Waste type
                        </label>
                        <select
                            value={waste}
                            onChange={(e) => setWaste(e.target.value)}
                            className="w-full mt-1 px-3 py-2.5 rounded-lg border border-gray-200 text-sm bg-white"
                        >
                            <option value="">All</option>
                            {wasteOptions.map((w) => (
                                <option key={w} value={w}>
                                    {w}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                            From
                        </label>
                        <input
                            type="date"
                            value={from}
                            onChange={(e) => setFrom(e.target.value)}
                            className="w-full mt-1 px-3 py-2.5 rounded-lg border border-gray-200 text-sm"
                        />
                    </div>
                    <div>
                        <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                            To
                        </label>
                        <input
                            type="date"
                            value={to}
                            onChange={(e) => setTo(e.target.value)}
                            className="w-full mt-1 px-3 py-2.5 rounded-lg border border-gray-200 text-sm"
                        />
                    </div>
                </div>
            </div>

            {/* List */}
            {filtered.length === 0 ? (
                <div className="bg-white rounded-2xl border border-gray-100 p-10 text-center text-sm text-gray-400">
                    No reports match your filters.
                </div>
            ) : (
                <div className="grid gap-4">
                    {filtered.map((r) => (
                        <div
                            key={r.id}
                            className="bg-white rounded-2xl border border-gray-100 p-5 flex gap-4 items-start"
                        >
                            <img
                                src={r.imageUrl}
                                alt=""
                                className="w-24 h-24 rounded-xl object-cover border border-gray-100"
                            />
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                    <p className="font-semibold text-gray-900 truncate">
                                        {r.event.title}
                                    </p>
                                    {r.needsReview ? (
                                        <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                                            <AlertTriangle size={12} /> needs review
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-green-50 text-green-700 border border-green-200">
                                            <CheckCircle2 size={12} /> ok
                                        </span>
                                    )}
                                    <span className="text-xs text-gray-400 ml-auto">
                                        {format(new Date(r.createdAt), "PPpp")}
                                    </span>
                                </div>
                                <p className="text-xs text-gray-500 mt-1 truncate">
                                    {r.event.location}
                                </p>

                                <div className="mt-3 flex flex-wrap gap-2">
                                    {r.wasteTypes.slice(0, 8).map((t) => (
                                        <span
                                            key={t}
                                            className="text-xs px-2.5 py-1 rounded-full bg-gray-100 text-gray-700"
                                        >
                                            {t}
                                        </span>
                                    ))}
                                    {r.estimatedWeightKg != null && (
                                        <span className="text-xs px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                                            {r.estimatedWeightKg.toFixed(2)} kg
                                        </span>
                                    )}
                                </div>

                                {r.summary && (
                                    <p className="text-sm text-gray-600 mt-3 line-clamp-2">
                                        {r.summary}
                                    </p>
                                )}
                            </div>

                            <button
                                onClick={() => downloadPdf(r)}
                                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-gray-900 text-white hover:bg-black"
                            >
                                <Download size={16} />
                                PDF
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

