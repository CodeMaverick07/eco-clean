import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import { format } from "date-fns";
import Link from "next/link";
import {
    CalendarDays,
    MapPin,
    Users,
    Clock,
    ArrowRight,
    CheckCircle2,
    Loader2,
    CalendarCheck,
    Star,
} from "lucide-react";
import { Metadata } from "next";
import PostEventFeedbackPrompt from "@/components/events/PostEventFeedbackPrompt";
import OngoingContributionPanel from "@/components/events/OngoingContributionPanel";

export const metadata: Metadata = {
    title: "My Events | EcoClean",
    description: "View the events you have joined.",
};

interface SearchParams {
    status?: string;
}

export default async function MyEventsPage({
    searchParams,
}: {
    searchParams: SearchParams;
}) {
    const session = await auth();
    if (!session?.user) redirect("/login");

    const statusFilter = searchParams.status || "all";

    const whereClause: any = { userId: session.user.id };
    if (statusFilter !== "all") {
        whereClause.event = {
            status: statusFilter.toUpperCase(),
        };
    }

    const participations = await prisma.eventParticipation.findMany({
        where: whereClause,
        orderBy: { event: { date: "desc" } },
        include: {
            event: {
                include: {
                    organizer: {
                        select: {
                            name: true,
                            image: true,
                            organizerProfile: { select: { averageRating: true } },
                        },
                    },
                    _count: { select: { participants: true } },
                            gallery: {
                                where: { uploadedById: session.user.id, type: { in: ["BEFORE", "AFTER"] } },
                                orderBy: { createdAt: "desc" },
                                select: {
                                    id: true,
                                    imageUrl: true,
                                    type: true,
                                    isApproved: true,
                                    caption: true,
                                },
                            },
                },
            },
        },
    });

    const tabs = [
        { value: "all", label: "All Events" },
        { value: "upcoming", label: "Upcoming" },
        { value: "ongoing", label: "Ongoing" },
        { value: "completed", label: "Completed" },
    ];

    const statusStyles: Record<string, string> = {
        UPCOMING: "bg-blue-100 text-blue-700",
        ONGOING: "bg-amber-100 text-amber-700",
        COMPLETED: "bg-green-100 text-green-700",
    };

    const statusIcons: Record<string, React.ReactNode> = {
        UPCOMING: <Clock size={12} />,
        ONGOING: <Loader2 size={12} className="animate-spin" />,
        COMPLETED: <CheckCircle2 size={12} />,
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                    <CalendarCheck size={24} className="text-green-600" />
                    My Events
                </h1>
                <p className="text-gray-500 mt-1 text-sm">
                    Events you&apos;ve joined as a volunteer.
                </p>
            </div>

            {/* Status Tabs */}
            <div className="flex gap-2 flex-wrap">
                {tabs.map((tab) => (
                    <Link
                        key={tab.value}
                        href={`/dashboard/events?status=${tab.value}`}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${statusFilter === tab.value
                                ? "bg-green-100 text-green-700"
                                : "text-gray-500 hover:bg-gray-100"
                            }`}
                    >
                        {tab.label}
                    </Link>
                ))}
            </div>

            {/* Events Grid */}
            {participations.length === 0 ? (
                <div className="text-center py-16 bg-white rounded-xl border border-gray-100">
                    <CalendarDays
                        size={48}
                        className="mx-auto mb-4 text-gray-300"
                    />
                    <h3 className="text-lg font-semibold text-gray-700 mb-1">
                        No events found
                    </h3>
                    <p className="text-gray-400 text-sm mb-4">
                        {statusFilter === "all"
                            ? "You haven't joined any events yet."
                            : `No ${statusFilter} events.`}
                    </p>
                    <Link
                        href="/events"
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 transition-colors"
                    >
                        Browse Events <ArrowRight size={14} />
                    </Link>
                </div>
            ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {participations.map((p) => {
                        const event = p.event;
                        return (
                            <div
                                key={p.id}
                                className="group bg-white rounded-xl border border-gray-100 overflow-hidden hover:shadow-md transition-all"
                            >
                                {/* Cover image or gradient */}
                                <div className="h-32 bg-gradient-to-br from-green-400 to-emerald-500 relative">
                                    {event.coverImage && (
                                        <img
                                            src={event.coverImage}
                                            alt=""
                                            className="w-full h-full object-cover"
                                        />
                                    )}
                                    <span
                                        className={`absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${statusStyles[event.status]
                                            }`}
                                    >
                                        {statusIcons[event.status]}
                                        {event.status}
                                    </span>
                                </div>

                                <div className="p-4 space-y-3">
                                    <Link href={`/events/${event.id}`}>
                                        <h3 className="font-semibold text-gray-900 group-hover:text-green-700 transition-colors truncate">
                                            {event.title}
                                        </h3>
                                    </Link>

                                    <div className="space-y-1.5 text-sm text-gray-500">
                                        <div className="flex items-center gap-2">
                                            <CalendarDays
                                                size={14}
                                                className="text-gray-400"
                                            />
                                            {format(
                                                new Date(event.date),
                                                "MMM dd, yyyy"
                                            )}
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <MapPin
                                                size={14}
                                                className="text-gray-400"
                                            />
                                            <span className="truncate">
                                                {event.location}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Users
                                                size={14}
                                                className="text-gray-400"
                                            />
                                            {event._count.participants}{" "}
                                            participants
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between pt-2 border-t border-gray-50">
                                        <div className="flex items-center gap-2">
                                            {event.organizer.image ? (
                                                <img
                                                    src={event.organizer.image}
                                                    alt=""
                                                    className="h-5 w-5 rounded-full object-cover"
                                                />
                                            ) : (
                                                <div className="h-5 w-5 rounded-full bg-green-100 flex items-center justify-center text-green-700 text-xs font-bold">
                                                    {event.organizer.name?.[0] ??
                                                        "?"}
                                                </div>
                                            )}
                                            <span className="text-xs text-gray-400 flex items-center gap-2">
                                                <span>{event.organizer.name}</span>
                                                {event.organizer.organizerProfile &&
                                                    event.organizer.organizerProfile.averageRating >
                                                        0 && (
                                                        <span className="inline-flex items-center gap-1 text-amber-600">
                                                            <Star
                                                                size={12}
                                                                className="fill-amber-400 text-amber-400"
                                                            />
                                                            {event.organizer.organizerProfile.averageRating.toFixed(
                                                                1
                                                            )}
                                                        </span>
                                                    )}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            {event.status === "COMPLETED" &&
                                                p.rating == null && (
                                                    <PostEventFeedbackPrompt
                                                        eventId={event.id}
                                                        eventTitle={event.title}
                                                        organizerName={
                                                            event.organizer.name ||
                                                            "Organizer"
                                                        }
                                                    />
                                                )}
                                            <span className="text-xs text-gray-400">
                                                Joined{" "}
                                                {format(
                                                    new Date(p.joinedAt),
                                                    "MMM dd"
                                                )}
                                            </span>
                                            {event.status === "UPCOMING" && (
                                                <span className="text-[11px] px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
                                                    Registered
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    {event.status === "ONGOING" && (
                                        <OngoingContributionPanel
                                            eventId={event.id}
                                            eventTitle={event.title}
                                            eventDate={event.date.toISOString()}
                                            eventLocation={event.location}
                                            volunteerName={session.user.name || "Volunteer"}
                                            initialImages={event.gallery as any}
                                        />
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
