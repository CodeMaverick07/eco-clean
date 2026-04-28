"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { format } from "date-fns";
import {
    ArrowLeft,
    BadgeCheck,
    Calendar,
    MapPin,
    Users,
    Recycle,
    Star,
    Award,
    MessageSquare,
    Loader2,
    ExternalLink,
} from "lucide-react";

interface OrganizerData {
    organizer: {
        id: string;
        name: string;
        image: string | null;
        email: string | null;
        role: string;
        createdAt: string;
        bio: string | null;
        isVerified: boolean;
        trustScore?: number;
        organizerBadges?: string[];
    };
    stats: {
        totalEvents: number;
        totalWasteKg: number;
        avgEventRating: number;
        avgOrganizerRating: number;
        totalParticipants: number;
        totalReviews: number;
    };
    events: {
        id: string;
        title: string;
        date: string;
        status: string;
        location: string;
        participants: number;
        wasteCollected: number;
        avgRating: number | null;
    }[];
    reviews: {
        eventTitle: string;
        eventId: string;
        rating: number | null;
        feedback: string;
        reviewerName: string | null;
        reviewerImage: string | null;
        date: string;
    }[];
}

export default function OrganizerProfilePage() {
    const params = useParams();
    const [data, setData] = useState<OrganizerData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        async function load() {
            try {
                const res = await fetch(`/api/organizers/${params.id}`);
                if (!res.ok) throw new Error("Not found");
                setData(await res.json());
            } catch {
                setError("Organizer not found");
            } finally {
                setLoading(false);
            }
        }
        load();
    }, [params.id]);

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <Loader2 size={32} className="animate-spin text-green-500" />
            </div>
        );
    }

    if (error || !data) {
        return (
            <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center">
                <p className="text-lg text-gray-500">{error || "Something went wrong"}</p>
                <Link href="/events" className="text-green-600 hover:underline mt-2 text-sm">← Back to events</Link>
            </div>
        );
    }

    const { organizer, stats, events, reviews } = data;

    return (
        <div className="min-h-screen bg-gray-50 py-10">
            <div className="container mx-auto max-w-4xl px-4 lg:px-8">
                <Link href="/events" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-6">
                    <ArrowLeft size={16} /> Back to Events
                </Link>

                {/* Profile Header */}
                <div className="bg-white rounded-2xl border border-gray-200 p-8 mb-6">
                    <div className="flex items-start gap-6">
                        {organizer.image ? (
                            <img src={organizer.image} alt="" className="w-20 h-20 rounded-2xl object-cover" />
                        ) : (
                            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center text-white text-2xl font-bold">
                                {organizer.name?.[0]}
                            </div>
                        )}
                        <div className="flex-1">
                            <div className="flex items-center gap-2">
                                <h1 className="text-2xl font-extrabold text-gray-900">{organizer.name}</h1>
                                {organizer.isVerified && (
                                    <BadgeCheck size={22} className="text-blue-500" />
                                )}
                            </div>
                            <p className="text-sm text-gray-500 mt-0.5">
                                {organizer.role} · Member since {format(new Date(organizer.createdAt), "MMM yyyy")}
                            </p>
                            {organizer.bio && (
                                <p className="text-sm text-gray-600 mt-3 leading-relaxed">{organizer.bio}</p>
                            )}
                        </div>
                    </div>

                    {/* Stats */}
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 mt-8">
                        <StatCard icon={<Calendar size={18} />} value={stats.totalEvents} label="Events" />
                        <StatCard icon={<Users size={18} />} value={stats.totalParticipants} label="Participants" />
                        <StatCard icon={<Recycle size={18} />} value={`${stats.totalWasteKg} kg`} label="Waste Collected" />
                        <StatCard icon={<Star size={18} />} value={stats.avgEventRating > 0 ? stats.avgEventRating.toFixed(1) : "N/A"} label="Event Rating" />
                        <StatCard icon={<BadgeCheck size={18} />} value={stats.avgOrganizerRating > 0 ? stats.avgOrganizerRating.toFixed(1) : "N/A"} label="Organizer Rating" />
                    </div>

                    {/* Trust score */}
                    <div className="mt-6">
                        <div className="flex items-center justify-between text-sm mb-2">
                            <span className="font-semibold text-gray-800">Trust Score</span>
                            <span className="text-gray-500">
                                {Math.round(organizer.trustScore || 0)}/100
                            </span>
                        </div>
                        <div className="w-full bg-gray-100 rounded-full h-2.5">
                            <div
                                className="bg-gradient-to-r from-indigo-500 to-emerald-500 h-2.5 rounded-full transition-all"
                                style={{ width: `${Math.min(100, Math.max(0, organizer.trustScore || 0))}%` }}
                            />
                        </div>
                        <p className="text-xs text-gray-400 mt-2">
                            Based on organizer ratings, completed events, and volunteer turnout.
                        </p>
                    </div>
                </div>

                {/* Organizer badges */}
                <div className="bg-white rounded-2xl border border-gray-200 p-6 mb-6">
                    <h2 className="font-bold text-gray-900 text-lg mb-4">Organizer Badges</h2>
                    {organizer.organizerBadges && organizer.organizerBadges.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                            {organizer.organizerBadges.map((b) => (
                                <span key={b} className="text-xs px-3 py-1 rounded-full bg-green-50 text-green-700 border border-green-200">
                                    {b}
                                </span>
                            ))}
                        </div>
                    ) : (
                        <p className="text-sm text-gray-400">No organizer badges yet.</p>
                    )}
                </div>

                {/* Past Events */}
                <div className="bg-white rounded-2xl border border-gray-200 p-6 mb-6">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="font-bold text-gray-900 text-lg">Events Organized</h2>
                        <span className="text-xs text-gray-400">{events.length} total</span>
                    </div>
                    <div className="space-y-3">
                        {events.map((event) => (
                            <Link
                                key={event.id}
                                href={`/events/${event.id}`}
                                className="flex items-center gap-4 p-4 rounded-xl border border-gray-100 hover:border-green-200 hover:bg-green-50/30 transition-all"
                            >
                                <div className="flex-1 min-w-0">
                                    <h3 className="font-semibold text-gray-900 text-sm truncate">{event.title}</h3>
                                    <div className="flex items-center gap-3 text-xs text-gray-500 mt-1">
                                        <span className="flex items-center gap-1">
                                            <Calendar size={11} /> {format(new Date(event.date), "MMM d, yyyy")}
                                        </span>
                                        <span className="flex items-center gap-1">
                                            <MapPin size={11} /> {event.location}
                                        </span>
                                        <span className="flex items-center gap-1">
                                            <Users size={11} /> {event.participants}
                                        </span>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3 flex-shrink-0">
                                    {event.avgRating !== null && (
                                        <span className="text-xs font-medium text-amber-600 flex items-center gap-0.5">
                                            <Star size={12} fill="currentColor" /> {event.avgRating}
                                        </span>
                                    )}
                                    <StatusBadge status={event.status} />
                                    <ExternalLink size={14} className="text-gray-400" />
                                </div>
                            </Link>
                        ))}
                    </div>
                </div>

                {/* Reviews */}
                {reviews.length > 0 && (
                    <div className="bg-white rounded-2xl border border-gray-200 p-6">
                        <h2 className="font-bold text-gray-900 text-lg mb-4">Volunteer Reviews</h2>
                        <div className="space-y-4">
                            {reviews.map((review, i) => (
                                <div key={i} className="border-b border-gray-50 pb-4 last:border-0 last:pb-0">
                                    <div className="flex items-center gap-3">
                                        {review.reviewerImage ? (
                                            <img src={review.reviewerImage} alt="" className="w-8 h-8 rounded-full" />
                                        ) : (
                                            <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-gray-600 text-xs font-bold">
                                                {review.reviewerName?.[0]}
                                            </div>
                                        )}
                                        <div>
                                            <p className="text-sm font-semibold text-gray-900">{review.reviewerName}</p>
                                            <p className="text-xs text-gray-400">{review.eventTitle}</p>
                                        </div>
                                        {review.rating && (
                                            <div className="ml-auto flex items-center gap-0.5 text-amber-500">
                                                {Array.from({ length: review.rating }, (_, i) => (
                                                    <Star key={i} size={12} fill="currentColor" />
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                    <p className="text-sm text-gray-600 mt-2 leading-relaxed">{review.feedback}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

function StatCard({ icon, value, label }: { icon: React.ReactNode; value: string | number; label: string }) {
    return (
        <div className="bg-gray-50 rounded-xl p-4 text-center">
            <div className="text-green-600 flex justify-center mb-1">{icon}</div>
            <p className="text-lg font-bold text-gray-900">{value}</p>
            <p className="text-xs text-gray-500">{label}</p>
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
        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${styles[status] || "bg-gray-100 text-gray-600"}`}>
            {status.toLowerCase()}
        </span>
    );
}
