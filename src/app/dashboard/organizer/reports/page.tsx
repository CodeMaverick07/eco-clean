import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { format } from "date-fns";
import { FileText, Filter, Search } from "lucide-react";
import ReportsClient from "./ReportsClient";

export default async function OrganizerReportsPage() {
    const session = await auth();
    if (!session?.user?.id) redirect("/login");
    if (session.user.role !== "ORGANIZER" && session.user.role !== "ADMIN") {
        redirect("/dashboard");
    }

    const [reports, events] = await Promise.all([
        prisma.aiStatReport.findMany({
            where: { organizerId: session.user.id },
            orderBy: { createdAt: "desc" },
            take: 50,
            include: {
                event: { select: { id: true, title: true, date: true, location: true } },
            },
        }),
        prisma.event.findMany({
            where: { organizerId: session.user.id },
            orderBy: { date: "desc" },
            select: { id: true, title: true },
        }),
    ]);

    return (
        <div className="space-y-6">
            <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                        <FileText size={22} className="text-indigo-600" />
                        Reports
                    </h1>
                    <p className="text-sm text-gray-500 mt-1">
                        Latest AI-generated statistical reports from uploads.
                    </p>
                </div>
            </div>

            <ReportsClient
                initialReports={reports.map((r) => ({
                    id: r.id,
                    createdAt: r.createdAt.toISOString(),
                    imageUrl: r.imageUrl,
                    event: {
                        id: r.event.id,
                        title: r.event.title,
                        date: r.event.date.toISOString(),
                        location: r.event.location,
                    },
                    wasteTypes: r.wasteTypes,
                    estimatedWeightKg: r.estimatedWeightKg,
                    confidence: (r.confidence as any) || null,
                    impactScore: r.impactScore,
                    summary: r.summary,
                    needsReview: r.needsReview,
                }))}
                events={events}
            />
        </div>
    );
}

