"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { format } from "date-fns";
import {
    Search,
    MapPin,
    CalendarDays,
    Users,
    Recycle,
    ChevronLeft,
    ChevronRight,
    Plus,
    Filter,
    SlidersHorizontal,
    Navigation,
    ArrowUpDown,
    X,
    Loader2,
    Map as MapIcon,
} from "lucide-react";
import EventsMap from "@/components/maps/EventsMap";

const TABS = ["ALL", "UPCOMING", "ONGOING", "COMPLETED"];
const SORT_OPTIONS = [
    { value: "soonest", label: "Soonest" },
    { value: "nearest", label: "Nearest" },
    { value: "mostParticipants", label: "Most Participants" },
    { value: "highestGoal", label: "Highest Waste Goal" },
];
const DISTANCE_OPTIONS = [
    { value: 0, label: "Any Distance" },
    { value: 5, label: "Within 5 km" },
    { value: 10, label: "Within 10 km" },
    { value: 25, label: "Within 25 km" },
    { value: 50, label: "Within 50 km" },
];

interface EventData {
    id: string;
    title: string;
    location: string;
    date: string;
    status: string;
    coverImage?: string | null;
    wasteGoalKg: number;
    distance?: number;
    latitude: number;
    longitude: number;
    organizer: { id: string; name: string | null; image: string | null };
    _count: { participants: number };
}

interface Props {
    userRole?: string;
    rewardSummary?: {
        points: number;
        badgesCount: number;
        tier: { name: string; icon: string | null; color: string | null; minPoints: number };
        nextTier: { name: string; minPoints: number } | null;
        earnedBadges: { badgeKey: string; earnedAt: Date | null }[];
        badges: string[];
    } | null;
}

export default function EventsClient({ userRole, rewardSummary }: Props) {
    const [events, setEvents] = useState<EventData[]>([]);
    const [mapEvents, setMapEvents] = useState<EventData[]>([]);
    const [ongoingEvents, setOngoingEvents] = useState<EventData[]>([]);
    const [loading, setLoading] = useState(true);
    const [query, setQuery] = useState("");
    const [status, setStatus] = useState("ALL");
    const [sortBy, setSortBy] = useState("soonest");
    const [distance, setDistance] = useState(0);
    const [dateFrom, setDateFrom] = useState("");
    const [dateTo, setDateTo] = useState("");
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [total, setTotal] = useState(0);
    const [showFilters, setShowFilters] = useState(false);
    const [userLat, setUserLat] = useState(0);
    const [userLng, setUserLng] = useState(0);
    const [geoLoading, setGeoLoading] = useState(false);
    const [showMap, setShowMap] = useState(false);
    const [showRewards, setShowRewards] = useState(false);
    const debounceRef = useRef<NodeJS.Timeout>();

    // Get user location
    const getUserLocation = useCallback(() => {
        if (!navigator.geolocation) return;
        setGeoLoading(true);
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                setUserLat(pos.coords.latitude);
                setUserLng(pos.coords.longitude);
                setGeoLoading(false);
            },
            () => setGeoLoading(false),
            { enableHighAccuracy: true }
        );
    }, []);

    const enableNearMe = useCallback(() => {
        getUserLocation();
        setSortBy("nearest");
        if (distance === 0) setDistance(25);
        setPage(1);
    }, [distance, getUserLocation]);

    // Fetch events
    const fetchEvents = useCallback(async () => {
        setLoading(true);
        const params = new URLSearchParams();
        params.set("page", page.toString());
        if (status !== "ALL") params.set("status", status);
        if (query) params.set("q", query);
        if (dateFrom) params.set("dateFrom", dateFrom);
        if (dateTo) params.set("dateTo", dateTo);
        params.set("sortBy", sortBy);
        if (userLat) params.set("lat", userLat.toString());
        if (userLng) params.set("lng", userLng.toString());
        if (distance > 0) params.set("distance", distance.toString());

        try {
            const res = await fetch(`/api/events?${params}`);
            const data = await res.json();
            setEvents(data.events || []);
            setTotalPages(data.pagination?.totalPages || 1);
            setTotal(data.pagination?.total || 0);
        } catch {
            setEvents([]);
        } finally {
            setLoading(false);
        }
    }, [page, status, query, dateFrom, dateTo, sortBy, userLat, userLng, distance]);

    const fetchOngoingEvents = useCallback(async () => {
        try {
            const res = await fetch("/api/events?status=ONGOING&limit=12&sortBy=soonest");
            const data = await res.json();
            setOngoingEvents(data.events || []);
        } catch {
            setOngoingEvents([]);
        }
    }, []);

    const fetchMapEvents = useCallback(async () => {
        try {
            const [upcomingRes, ongoingRes] = await Promise.all([
                fetch("/api/events?status=UPCOMING&limit=100&sortBy=soonest"),
                fetch("/api/events?status=ONGOING&limit=100&sortBy=soonest"),
            ]);
            const [upcomingData, ongoingData] = await Promise.all([
                upcomingRes.json(),
                ongoingRes.json(),
            ]);
            setMapEvents([...(upcomingData.events || []), ...(ongoingData.events || [])]);
        } catch {
            setMapEvents([]);
        }
    }, []);

    // Debounced fetch for search
    useEffect(() => {
        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(fetchEvents, 300);
        return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
    }, [fetchEvents]);

    useEffect(() => {
        fetchOngoingEvents();
    }, [fetchOngoingEvents]);

    useEffect(() => {
        if (showMap) fetchMapEvents();
    }, [showMap, fetchMapEvents]);

    // Auto-get location for distance/nearest
    useEffect(() => {
        if ((distance > 0 || sortBy === "nearest") && userLat === 0) {
            getUserLocation();
        }
    }, [distance, sortBy, userLat, getUserLocation]);

    const clearFilters = () => {
        setQuery("");
        setStatus("ALL");
        setSortBy("soonest");
        setDistance(0);
        setDateFrom("");
        setDateTo("");
        setPage(1);
    };

    const hasActiveFilters = query || status !== "ALL" || sortBy !== "soonest" || distance > 0 || dateFrom || dateTo;

    return (
        <div className="min-h-screen bg-gray-50">
            <div className="container mx-auto max-w-7xl px-4 lg:px-8 py-10">
                {/* Header */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
                    <div>
                        <h1 className="text-3xl font-extrabold text-gray-900">Cleanup Events</h1>
                        <p className="text-gray-500 mt-1">Find and join community cleanup drives near you.</p>
                    </div>
                    <div className="flex items-center gap-3 w-full sm:w-auto">
                        {(userRole === "ORGANIZER" || userRole === "ADMIN") && (
                            <Link
                                href="/events/create"
                                className="inline-flex items-center gap-2 bg-green-600 text-white px-5 py-2.5 rounded-lg font-medium text-sm hover:bg-green-700 transition-colors shadow-sm"
                            >
                                <Plus size={18} /> Create Event
                            </Link>
                        )}
                        {rewardSummary && userRole === "VOLUNTEER" && (
                            <div className="relative ml-auto sm:ml-0">
                                <button
                                    type="button"
                                    onClick={() => setShowRewards((v) => !v)}
                                    className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 transition-colors"
                                >
                                    <span className="text-sm">{rewardSummary.tier.icon || "🏅"}</span>
                                    <span className="text-xs font-semibold text-indigo-700">
                                        {rewardSummary.points.toLocaleString()} pts
                                    </span>
                                    <span className="hidden sm:inline text-xs text-indigo-600">
                                        {rewardSummary.tier.name}
                                    </span>
                                </button>
                                {showRewards && (
                                    <div className="absolute right-0 top-full mt-2 w-80 max-w-[90vw] bg-white border border-gray-200 rounded-xl shadow-lg p-4 z-20">
                                        <p className="text-sm font-semibold text-gray-900">
                                            Reward Collection
                                        </p>
                                        <p className="text-xs text-gray-500 mt-0.5">
                                            {rewardSummary.tier.name} • {rewardSummary.points} points • {rewardSummary.badgesCount} badges
                                        </p>
                                        {rewardSummary.nextTier && (
                                            <div className="mt-3">
                                                <div className="flex justify-between text-[11px] text-gray-500 mb-1">
                                                    <span>Progress to {rewardSummary.nextTier.name}</span>
                                                    <span>{rewardSummary.points}/{rewardSummary.nextTier.minPoints}</span>
                                                </div>
                                                <div className="w-full bg-gray-100 rounded-full h-2">
                                                    <div className="bg-indigo-500 h-2 rounded-full" style={{ width: `${Math.min((rewardSummary.points / rewardSummary.nextTier.minPoints) * 100, 100)}%` }} />
                                                </div>
                                            </div>
                                        )}
                                        <div className="mt-3">
                                            <p className="text-[11px] uppercase tracking-wider text-gray-400 mb-2">Earned badges</p>
                                            <div className="flex flex-wrap gap-1.5">
                                                {rewardSummary.badges.length ? rewardSummary.badges.map((b) => (
                                                    <span key={b} className="text-[11px] px-2 py-1 rounded-full bg-green-50 text-green-700 border border-green-200">
                                                        {b}
                                                    </span>
                                                )) : <span className="text-xs text-gray-400">No badges yet</span>}
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {/* Search + Filters */}
                {ongoingEvents.length > 0 && (
                    <div className="mb-6">
                        <div className="flex items-center justify-between mb-2">
                            <h2 className="text-sm font-semibold text-red-600">Ongoing Now 🔴 LIVE</h2>
                            <span className="text-xs text-gray-500">{ongoingEvents.length} live events</span>
                        </div>
                        <div className="flex gap-3 overflow-x-auto pb-2">
                            {ongoingEvents.map((event) => (
                                <Link
                                    key={event.id}
                                    href={`/events/${event.id}`}
                                    className="min-w-[260px] rounded-xl border border-red-200 bg-white p-3 hover:shadow-sm transition-shadow"
                                >
                                    <div className="flex items-center justify-between gap-2 mb-1.5">
                                        <p className="font-semibold text-sm text-gray-900 truncate">{event.title}</p>
                                        <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200">
                                            <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                                            LIVE
                                        </span>
                                    </div>
                                    <p className="text-xs text-gray-500 truncate inline-flex items-center gap-1">
                                        <MapPin size={12} /> {event.location}
                                    </p>
                                    <p className="text-xs text-gray-500 mt-1 inline-flex items-center gap-1">
                                        <Users size={12} /> {event._count.participants} participants
                                    </p>
                                </Link>
                            ))}
                        </div>
                    </div>
                )}

                <div className="bg-white rounded-xl border border-gray-100 p-4 mb-8 space-y-4">
                    {/* Search bar */}
                    <div className="flex gap-3">
                        <div className="relative flex-1">
                            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                            <input
                                type="text"
                                value={query}
                                onChange={(e) => { setQuery(e.target.value); setPage(1); }}
                                placeholder="Search events by name, location, or organizer..."
                                className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
                            />
                        </div>
                        <button
                            onClick={() => setShowFilters(!showFilters)}
                            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium border transition-colors ${showFilters
                                    ? "bg-green-100 text-green-700 border-green-200"
                                    : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                                }`}
                        >
                            <SlidersHorizontal size={16} />
                            Filters
                            {hasActiveFilters && (
                                <span className="w-2 h-2 rounded-full bg-green-500" />
                            )}
                        </button>
                    </div>

                    {/* Near me + Map toggle */}
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <button
                            type="button"
                            onClick={enableNearMe}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 transition-colors"
                        >
                            <Navigation size={16} />
                            Events Near Me
                        </button>

                        <button
                            type="button"
                            onClick={() => setShowMap((v) => !v)}
                            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${showMap
                                ? "bg-gray-900 text-white border-gray-900"
                                : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
                                }`}
                        >
                            <MapIcon size={16} />
                            {showMap ? "Hide Map" : "Map View"}
                        </button>
                    </div>

                    {/* Status tabs */}
                    <div className="flex gap-2">
                        {TABS.map((tab) => (
                            <button
                                key={tab}
                                onClick={() => { setStatus(tab); setPage(1); }}
                                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${status === tab
                                        ? "bg-green-100 text-green-700"
                                        : "text-gray-500 hover:bg-gray-100 hover:text-gray-700"
                                    }`}
                            >
                                {tab === "ALL" ? "All" : tab.charAt(0) + tab.slice(1).toLowerCase()}
                            </button>
                        ))}
                    </div>

                    {/* Advanced filters */}
                    {showFilters && (
                        <div className="border-t border-gray-100 pt-4 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            {/* Date From */}
                            <div>
                                <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">From</label>
                                <input
                                    type="date"
                                    value={dateFrom}
                                    onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
                                />
                            </div>
                            {/* Date To */}
                            <div>
                                <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">To</label>
                                <input
                                    type="date"
                                    value={dateTo}
                                    onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
                                />
                            </div>
                            {/* Distance */}
                            <div>
                                <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                                    <Navigation size={12} className="inline mr-1" />
                                    Distance
                                </label>
                                <select
                                    value={distance}
                                    onChange={(e) => { setDistance(Number(e.target.value)); setPage(1); }}
                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
                                >
                                    {DISTANCE_OPTIONS.map((opt) => (
                                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                                    ))}
                                </select>
                            </div>
                            {/* Sort */}
                            <div>
                                <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                                    <ArrowUpDown size={12} className="inline mr-1" />
                                    Sort By
                                </label>
                                <select
                                    value={sortBy}
                                    onChange={(e) => { setSortBy(e.target.value); setPage(1); }}
                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
                                >
                                    {SORT_OPTIONS.map((opt) => (
                                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    )}

                    {/* Clear + result count */}
                    {hasActiveFilters && (
                        <div className="flex items-center justify-between">
                            <span className="text-xs text-gray-500">{total} event{total !== 1 ? "s" : ""} found</span>
                            <button onClick={clearFilters} className="text-xs text-red-500 hover:text-red-600 flex items-center gap-1">
                                <X size={12} /> Clear all filters
                            </button>
                        </div>
                    )}
                </div>

                {/* Loading */}
                {(loading || geoLoading) && (
                    <div className="flex items-center justify-center py-20">
                        <Loader2 size={32} className="animate-spin text-green-500" />
                    </div>
                )}

                {/* Map */}
                {!loading && !geoLoading && showMap && mapEvents.length > 0 && (
                    <div className="mb-8">
                        <EventsMap
                            events={mapEvents.map((e) => ({
                                id: e.id,
                                title: e.title,
                                latitude: e.latitude,
                                longitude: e.longitude,
                                location: e.location,
                                date: e.date,
                                status: e.status,
                            }))}
                            userLat={userLat || undefined}
                            userLng={userLng || undefined}
                        />
                        <p className="text-xs text-gray-400 mt-2">
                            Tip: click a pin to open the event page.
                        </p>
                    </div>
                )}

                {/* Event Grid */}
                {!loading && !geoLoading && events.length === 0 && (
                    <div className="text-center py-20">
                        <Filter size={48} className="mx-auto text-gray-300 mb-4" />
                        <h3 className="text-lg font-semibold text-gray-700">No events found</h3>
                        <p className="text-gray-400 text-sm mt-1">Try adjusting your search or filters.</p>
                    </div>
                )}

                {!loading && !geoLoading && events.length > 0 && (
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {events.map((event) => (
                            <div key={event.id} className="group bg-white rounded-xl border border-gray-100 overflow-hidden hover:shadow-lg hover:-translate-y-1 transition-all">
                                <Link href={`/events/${event.id}`}>
                                    {/* Cover */}
                                    <div className="h-44 bg-gradient-to-br from-green-100 to-emerald-100 relative overflow-hidden">
                                        {event.coverImage ? (
                                            <img src={event.coverImage} alt={event.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center">
                                                <Recycle size={48} className="text-green-300" />
                                            </div>
                                        )}
                                        <StatusBadge status={event.status} />
                                        {event.distance !== undefined && event.distance > 0 && (
                                            <span className="absolute bottom-3 left-3 px-2 py-0.5 rounded-full bg-white/90 text-xs font-medium text-gray-700 shadow-sm">
                                                <Navigation size={10} className="inline mr-0.5" />
                                                {event.distance.toFixed(1)} km
                                            </span>
                                        )}
                                    </div>
                                </Link>

                                {/* Content */}
                                <div className="p-5">
                                    <Link href={`/events/${event.id}`}>
                                        <h3 className="font-bold text-gray-900 text-lg mb-2 group-hover:text-green-700 transition-colors line-clamp-1">
                                            {event.title}
                                        </h3>
                                    </Link>

                                    <div className="space-y-2 text-sm text-gray-500 mb-4">
                                        <div className="flex items-center gap-2">
                                            <CalendarDays size={14} className="text-gray-400" />
                                            {format(new Date(event.date), "MMM dd, yyyy · h:mm a")}
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <MapPin size={14} className="text-gray-400" />
                                            <span className="truncate">{event.location}</span>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between pt-3 border-t border-gray-50">
                                        <div className="flex items-center gap-4 text-xs text-gray-500">
                                            <span className="flex items-center gap-1">
                                                <Users size={13} /> {event._count.participants}
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <Recycle size={13} /> {event.wasteGoalKg} kg goal
                                            </span>
                                        </div>
                                        <Link
                                            href={`/organizers/${event.organizer.id}`}
                                            onClick={(e) => e.stopPropagation()}
                                            className="flex items-center gap-1.5 hover:text-green-700 transition-colors"
                                        >
                                            {event.organizer.image ? (
                                                <img src={event.organizer.image} alt="" className="h-5 w-5 rounded-full" />
                                            ) : (
                                                <div className="h-5 w-5 rounded-full bg-green-100 flex items-center justify-center text-green-700 text-[10px] font-bold">
                                                    {event.organizer.name?.[0]}
                                                </div>
                                            )}
                                            <span className="text-xs text-gray-500 hover:text-green-700 truncate max-w-[80px]">
                                                {event.organizer.name}
                                            </span>
                                        </Link>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* Pagination */}
                {totalPages > 1 && !loading && (
                    <div className="flex items-center justify-center gap-2 mt-10">
                        <button
                            disabled={page <= 1}
                            onClick={() => setPage(page - 1)}
                            className="h-9 w-9 flex items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100 disabled:text-gray-300 disabled:cursor-not-allowed transition-colors"
                        >
                            <ChevronLeft size={16} />
                        </button>
                        {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                            <button
                                key={p}
                                onClick={() => setPage(p)}
                                className={`h-9 w-9 flex items-center justify-center rounded-lg text-sm font-medium transition-colors ${p === page ? "bg-green-600 text-white" : "text-gray-600 hover:bg-gray-100"
                                    }`}
                            >
                                {p}
                            </button>
                        ))}
                        <button
                            disabled={page >= totalPages}
                            onClick={() => setPage(page + 1)}
                            className="h-9 w-9 flex items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100 disabled:text-gray-300 disabled:cursor-not-allowed transition-colors"
                        >
                            <ChevronRight size={16} />
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}

function StatusBadge({ status }: { status: string }) {
    const styles: Record<string, string> = {
        UPCOMING: "bg-blue-500",
        ONGOING: "bg-amber-500",
        COMPLETED: "bg-green-600",
    };
    return (
        <span className={`absolute top-3 right-3 px-2.5 py-1 rounded-full text-xs font-bold text-white shadow-sm capitalize ${styles[status] || "bg-gray-500"}`}>
            {status.toLowerCase()}
        </span>
    );
}
