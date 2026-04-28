"use client";

import { useEffect, useMemo, useState } from "react";
import {
    Shield,
    BadgeCheck,
    XCircle,
    Loader2,
    Users,
    Search,
    CheckCircle2,
    AlertTriangle,
    Flag,
    BarChart3,
} from "lucide-react";

interface OrganizerRow {
    id: string;
    name: string | null;
    email: string | null;
    image: string | null;
    organizerProfile: {
        id: string;
        isVerified: boolean;
        totalEventsOrganized: number;
    } | null;
    _count: { organizedEvents: number };
}

interface VerificationRequestRow {
    userId: string;
    name: string | null;
    email: string | null;
    image: string | null;
    requestedAt: string | null;
    trustScore: number;
}

interface AbuseReportRow {
    id: string;
    targetType: "USER" | "EVENT";
    targetId: string;
    reason: string;
    status: "OPEN" | "RESOLVED" | "REJECTED";
    createdAt: string;
    reporter: { id: string; name: string | null; email: string | null };
    resolvedBy: { id: string; name: string | null; email: string | null } | null;
}

export default function AdminClient() {
    const [organizers, setOrganizers] = useState<OrganizerRow[]>([]);
    const [requests, setRequests] = useState<VerificationRequestRow[]>([]);
    const [reports, setReports] = useState<AbuseReportRow[]>([]);
    const [stats, setStats] = useState<any>(null);

    const [loading, setLoading] = useState(true);
    const [toggling, setToggling] = useState<string | null>(null);
    const [query, setQuery] = useState("");
    const [msg, setMsg] = useState<string | null>(null);

    useEffect(() => {
        refreshAll();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    async function refreshAll() {
        setLoading(true);
        setMsg(null);
        try {
            const [orgRes, reqRes, repRes, statRes] = await Promise.all([
                fetch("/api/admin/organizers"),
                fetch("/api/admin/verification-requests"),
                fetch("/api/admin/abuse-reports"),
                fetch("/api/admin/stats"),
            ]);

            const orgData = await orgRes.json();
            const reqData = await reqRes.json();
            const repData = await repRes.json();
            const statData = await statRes.json();

            setOrganizers(orgData.organizers || []);
            setRequests(reqData.requests || []);
            setReports(repData.reports || []);
            setStats(statData.stats || null);
        } catch {
            setMsg("Failed to load admin data.");
        } finally {
            setLoading(false);
        }
    }

    async function toggleVerify(userId: string, currentVerified: boolean) {
        setToggling(userId);
        setMsg(null);
        try {
            await fetch("/api/admin/verify-organizer", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ userId, verified: !currentVerified }),
            });
            setOrganizers((prev) =>
                prev.map((o) =>
                    o.id === userId
                        ? {
                              ...o,
                              organizerProfile: o.organizerProfile
                                  ? { ...o.organizerProfile, isVerified: !currentVerified }
                                  : {
                                        id: "",
                                        isVerified: !currentVerified,
                                        totalEventsOrganized: 0,
                                    },
                          }
                        : o
                )
            );
        } catch {
            setMsg("Failed to update verification.");
        } finally {
            setToggling(null);
        }
    }

    async function handleVerificationRequest(userId: string, approve: boolean) {
        setToggling(userId);
        setMsg(null);
        try {
            const res = await fetch("/api/admin/verification-requests", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ userId, approve }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error || "Failed");
            setRequests((prev) => prev.filter((r) => r.userId !== userId));
            setMsg(approve ? "Organizer verified." : "Verification request rejected.");
        } catch (e: any) {
            setMsg(e?.message || "Failed to handle request.");
        } finally {
            setToggling(null);
        }
    }

    async function resolveReport(id: string, status: "RESOLVED" | "REJECTED") {
        setToggling(id);
        setMsg(null);
        try {
            const res = await fetch("/api/admin/abuse-reports", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id, status }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error || "Failed");
            setReports((prev) =>
                prev.map((r) => (r.id === id ? { ...r, status } : r))
            );
            setMsg(status === "RESOLVED" ? "Report resolved." : "Report rejected.");
        } catch (e: any) {
            setMsg(e?.message || "Failed to update report.");
        } finally {
            setToggling(null);
        }
    }

    const filtered = useMemo(() => {
        return organizers.filter(
            (o) =>
                !query ||
                o.name?.toLowerCase().includes(query.toLowerCase()) ||
                o.email?.toLowerCase().includes(query.toLowerCase())
        );
    }, [organizers, query]);

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <Loader2 size={32} className="animate-spin text-green-500" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 py-10">
            <div className="container mx-auto max-w-6xl px-4 lg:px-8 space-y-8">
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-extrabold text-gray-900 flex items-center gap-3">
                            <Shield size={24} className="text-indigo-500" />
                            Admin Dashboard
                        </h1>
                        <p className="text-sm text-gray-500 mt-1">
                            Verification requests, abuse reports, and platform stats
                        </p>
                    </div>
                    <button
                        onClick={refreshAll}
                        className="px-4 py-2 rounded-lg text-sm font-medium bg-white border border-gray-200 hover:bg-gray-50"
                    >
                        Refresh
                    </button>
                </div>

                {msg && (
                    <div className="bg-white rounded-xl border border-gray-200 p-4 text-sm text-gray-700 flex items-center gap-2">
                        <CheckCircle2 size={18} className="text-green-600" />
                        {msg}
                    </div>
                )}

                {/* Platform stats */}
                {stats && (
                    <div className="bg-white rounded-2xl border border-gray-200 p-6">
                        <h2 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                            <BarChart3 size={18} className="text-emerald-600" /> Platform Stats
                        </h2>
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                            <Stat value={stats.totalEvents} label="Events" />
                            <Stat value={stats.totalVolunteers} label="Volunteers" />
                            <Stat value={stats.totalOrganizers} label="Organizers" />
                            <Stat value={`${stats.totalWasteKg} kg`} label="Waste" />
                            <Stat value={stats.openAbuseReports} label="Open reports" />
                        </div>
                    </div>
                )}

                {/* Verification requests */}
                <div className="bg-white rounded-2xl border border-gray-200 p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="font-bold text-gray-900 text-lg">
                            Verification Requests
                        </h2>
                        <span className="text-xs text-gray-400">
                            {requests.length} pending
                        </span>
                    </div>
                    {requests.length === 0 ? (
                        <p className="text-sm text-gray-400">
                            No pending verification requests.
                        </p>
                    ) : (
                        <div className="space-y-3">
                            {requests.map((r) => (
                                <div
                                    key={r.userId}
                                    className="flex items-center gap-3 p-4 rounded-xl border border-gray-100"
                                >
                                    {r.image ? (
                                        <img
                                            src={r.image}
                                            alt=""
                                            className="w-10 h-10 rounded-full"
                                        />
                                    ) : (
                                        <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center text-green-700 text-sm font-bold">
                                            {r.name?.[0] || "O"}
                                        </div>
                                    )}
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-semibold text-gray-900 truncate">
                                            {r.name}
                                        </p>
                                        <p className="text-xs text-gray-400 truncate">
                                            {r.email} • Trust {Math.round(r.trustScore)}/100
                                        </p>
                                    </div>
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => handleVerificationRequest(r.userId, true)}
                                            disabled={toggling === r.userId}
                                            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
                                        >
                                            Approve
                                        </button>
                                        <button
                                            onClick={() => handleVerificationRequest(r.userId, false)}
                                            disabled={toggling === r.userId}
                                            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-gray-100 text-gray-700 hover:bg-gray-200 disabled:opacity-50"
                                        >
                                            Reject
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Abuse reports */}
                <div className="bg-white rounded-2xl border border-gray-200 p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="font-bold text-gray-900 text-lg flex items-center gap-2">
                            <Flag size={18} className="text-red-600" /> Abuse Reports
                        </h2>
                        <span className="text-xs text-gray-400">
                            {reports.filter((r) => r.status === "OPEN").length} open
                        </span>
                    </div>

                    {reports.length === 0 ? (
                        <p className="text-sm text-gray-400">No reports.</p>
                    ) : (
                        <div className="space-y-3">
                            {reports.map((r) => {
                                const busy = toggling === r.id;
                                const open = r.status === "OPEN";
                                return (
                                    <div
                                        key={r.id}
                                        className="p-4 rounded-xl border border-gray-100 space-y-2"
                                    >
                                        <div className="flex items-center gap-2 text-sm">
                                            <span className="font-semibold text-gray-900">
                                                {r.targetType}
                                            </span>
                                            <span className="text-gray-400">•</span>
                                            <span className="text-gray-600 truncate">
                                                {r.targetId}
                                            </span>
                                            <span className="ml-auto text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-700">
                                                {r.status}
                                            </span>
                                        </div>
                                        <p className="text-sm text-gray-700 whitespace-pre-wrap">
                                            {r.reason}
                                        </p>
                                        <p className="text-xs text-gray-400">
                                            Reported by {r.reporter?.email || r.reporter?.name || "user"}
                                        </p>

                                        {open ? (
                                            <div className="flex gap-2 pt-1">
                                                <button
                                                    onClick={() => resolveReport(r.id, "RESOLVED")}
                                                    disabled={busy}
                                                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-green-600 text-white hover:bg-green-700 disabled:opacity-50"
                                                >
                                                    Resolve
                                                </button>
                                                <button
                                                    onClick={() => resolveReport(r.id, "REJECTED")}
                                                    disabled={busy}
                                                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-gray-100 text-gray-700 hover:bg-gray-200 disabled:opacity-50"
                                                >
                                                    Reject
                                                </button>
                                            </div>
                                        ) : (
                                            <div className="flex items-center gap-2 text-xs text-gray-400 pt-1">
                                                <AlertTriangle size={14} />
                                                Closed
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Organizer verification table (existing) */}
                <div className="bg-white rounded-2xl border border-gray-200 p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="font-bold text-gray-900 text-lg">
                            Organizers
                        </h2>
                    </div>

                    {/* Search */}
                    <div className="relative mb-4">
                        <Search
                            size={18}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                        />
                        <input
                            type="text"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Search organizers by name or email..."
                            className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 bg-white"
                        />
                    </div>

                    <div className="rounded-xl border border-gray-200 overflow-hidden">
                        <table className="w-full">
                            <thead>
                                <tr className="bg-gray-50 border-b border-gray-200">
                                    <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                        Organizer
                                    </th>
                                    <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                        Email
                                    </th>
                                    <th className="text-center px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                        Events
                                    </th>
                                    <th className="text-center px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                        Status
                                    </th>
                                    <th className="text-right px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                        Action
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {filtered.map((org) => {
                                    const isVerified = org.organizerProfile?.isVerified || false;
                                    const isToggling = toggling === org.id;

                                    return (
                                        <tr
                                            key={org.id}
                                            className="border-b border-gray-100 hover:bg-gray-50/50 transition-colors"
                                        >
                                            <td className="px-5 py-4">
                                                <div className="flex items-center gap-3">
                                                    {org.image ? (
                                                        <img
                                                            src={org.image}
                                                            alt=""
                                                            className="w-9 h-9 rounded-full"
                                                        />
                                                    ) : (
                                                        <div className="w-9 h-9 rounded-full bg-green-100 flex items-center justify-center text-green-700 text-sm font-bold">
                                                            {org.name?.[0]}
                                                        </div>
                                                    )}
                                                    <span className="font-medium text-gray-900 text-sm">
                                                        {org.name}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-5 py-4 text-sm text-gray-500">
                                                {org.email}
                                            </td>
                                            <td className="px-5 py-4 text-sm text-gray-700 text-center font-medium">
                                                {org._count.organizedEvents}
                                            </td>
                                            <td className="px-5 py-4 text-center">
                                                {isVerified ? (
                                                    <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 bg-blue-50 px-2.5 py-1 rounded-full">
                                                        <BadgeCheck size={14} /> Verified
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-500 bg-gray-100 px-2.5 py-1 rounded-full">
                                                        <XCircle size={14} /> Unverified
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-5 py-4 text-right">
                                                <button
                                                    onClick={() => toggleVerify(org.id, isVerified)}
                                                    disabled={isToggling}
                                                    className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-medium transition-all disabled:opacity-50 ${
                                                        isVerified
                                                            ? "bg-red-50 text-red-600 hover:bg-red-100 border border-red-200"
                                                            : "bg-blue-600 text-white hover:bg-blue-700 shadow-sm"
                                                    }`}
                                                >
                                                    {isToggling ? (
                                                        <Loader2
                                                            size={12}
                                                            className="animate-spin"
                                                        />
                                                    ) : isVerified ? (
                                                        <>
                                                            <XCircle size={12} /> Unverify
                                                        </>
                                                    ) : (
                                                        <>
                                                            <BadgeCheck size={12} /> Verify
                                                        </>
                                                    )}
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>

                        {filtered.length === 0 && (
                            <div className="text-center py-10">
                                <Users size={36} className="mx-auto text-gray-300 mb-2" />
                                <p className="text-sm text-gray-400">No organizers found</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

function Stat({ value, label }: { value: string | number; label: string }) {
    return (
        <div className="bg-gray-50 rounded-xl p-4 text-center">
            <p className="text-lg font-bold text-gray-900">{value}</p>
            <p className="text-xs text-gray-500">{label}</p>
        </div>
    );
}

