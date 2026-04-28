import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Award, Download, Calendar, MapPin } from "lucide-react";
import CertificateClient from "./CertificateClient";

export default async function CertificatesPage() {
    const session = await auth();
    if (!session?.user?.id) redirect("/login");

    // Get events where user participated and event is COMPLETED
    const participations = await prisma.eventParticipation.findMany({
        where: { userId: session.user.id },
        include: {
            event: {
                select: {
                    id: true,
                    title: true,
                    date: true,
                    location: true,
                    status: true,
                    organizer: { select: { name: true } },
                    wasteReports: {
                        where: { userId: session.user.id, isValid: true },
                        select: { weightKg: true },
                    },
                },
            },
        },
        orderBy: { joinedAt: "desc" },
    });

    // Get existing certificates
    const certificates = await prisma.certificate.findMany({
        where: { userId: session.user.id },
        select: { eventId: true, certificateUrl: true },
    });

    const certMap = new Map(certificates.map((c) => [c.eventId, c.certificateUrl]));

    const events = participations.map((p) => ({
        id: p.event.id,
        title: p.event.title,
        date: p.event.date.toISOString(),
        location: p.event.location,
        status: p.event.status,
        organizerName: p.event.organizer?.name || "Organizer",
        wasteKg: p.event.wasteReports.reduce((sum, r) => sum + r.weightKg, 0),
        pointsEarned: 50,
        certificateIssued: p.certificateIssued,
        certificateUrl: certMap.get(p.event.id) || null,
    }));

    const completedEvents = events.filter((e) => e.status === "COMPLETED");
    const upcomingEvents = events.filter((e) => e.status !== "COMPLETED");

    return (
        <div className="space-y-8">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
                    <Award size={24} className="text-amber-500" />
                    My Certificates
                </h1>
                <p className="text-sm text-gray-500 mt-1">
                    Download certificates for completed cleanup events
                </p>
            </div>

            {/* Completed Events */}
            {completedEvents.length > 0 ? (
                <div className="space-y-4">
                    <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">
                        Completed Events ({completedEvents.length})
                    </h2>
                    <CertificateClient
                        events={completedEvents}
                        userName={session.user.name || "Volunteer"}
                    />
                </div>
            ) : (
                <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
                    <Award size={48} className="mx-auto text-gray-300 mb-4" />
                    <h3 className="text-lg font-semibold text-gray-500">No certificates yet</h3>
                    <p className="text-sm text-gray-400 mt-1">
                        Certificates are issued when events you&apos;ve joined are marked as completed.
                    </p>
                </div>
            )}

            {/* Upcoming / Ongoing Events */}
            {upcomingEvents.length > 0 && (
                <div className="space-y-4">
                    <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">
                        Upcoming / Ongoing Events ({upcomingEvents.length})
                    </h2>
                    <div className="grid gap-3">
                        {upcomingEvents.map((event) => (
                            <div
                                key={event.id}
                                className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-4 opacity-60"
                            >
                                <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center">
                                    <Award size={20} className="text-gray-400" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="font-medium text-gray-700 truncate">{event.title}</p>
                                    <p className="text-xs text-gray-400 flex items-center gap-1">
                                        <MapPin size={12} /> {event.location}
                                    </p>
                                </div>
                                <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-amber-100 text-amber-700">
                                    {event.status}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
