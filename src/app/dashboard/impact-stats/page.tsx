import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import ImpactStatsClient from "./ImpactStatsClient";

export default async function ImpactStatsPage() {
    const session = await auth();
    if (!session?.user?.id) redirect("/login");

    const userId = session.user.id;
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { reliabilityScore: true },
    });

    const participations = await prisma.eventParticipation.findMany({
        where: { userId },
        include: {
            event: {
                select: {
                    id: true,
                    title: true,
                    date: true,
                    location: true,
                },
            },
        },
        orderBy: { joinedAt: "desc" },
    });

    const eventIds = Array.from(new Set(participations.map((p) => p.eventId)));

    const [reports, galleries] = await Promise.all([
        prisma.wasteReport.findMany({
            where: { userId, eventId: { in: eventIds }, isValid: true },
            select: {
                id: true,
                eventId: true,
                weightKg: true,
                detectedWasteTypes: true,
                createdAt: true,
            },
        }),
        prisma.eventGallery.findMany({
            where: {
                eventId: { in: eventIds },
                isApproved: true,
                type: { in: ["BEFORE", "AFTER"] },
            },
            select: {
                id: true,
                eventId: true,
                imageUrl: true,
                type: true,
                caption: true,
                createdAt: true,
            },
            orderBy: { createdAt: "desc" },
        }),
    ]);

    const reportsByEvent = new Map<string, typeof reports>();
    reports.forEach((r) => {
        const list = reportsByEvent.get(r.eventId) || [];
        list.push(r);
        reportsByEvent.set(r.eventId, list);
    });

    const galleriesByEvent = new Map<string, typeof galleries>();
    galleries.forEach((g) => {
        const list = galleriesByEvent.get(g.eventId) || [];
        list.push(g);
        galleriesByEvent.set(g.eventId, list);
    });

    const eventImpactData = participations.map((p) => {
        const eventReports = reportsByEvent.get(p.eventId) || [];
        const eventGalleries = galleriesByEvent.get(p.eventId) || [];
        const wasteKg = eventReports.reduce((sum, r) => sum + r.weightKg, 0);
        const impactScore = Math.round(wasteKg * 10 + 50);
        const typeBreakdown: Record<string, number> = {};
        for (const report of eventReports) {
            if (!report.detectedWasteTypes.length) {
                typeBreakdown.Other = (typeBreakdown.Other || 0) + report.weightKg;
                continue;
            }
            const splitWeight = report.weightKg / report.detectedWasteTypes.length;
            for (const wt of report.detectedWasteTypes) {
                const key = wt || "Other";
                typeBreakdown[key] = (typeBreakdown[key] || 0) + splitWeight;
            }
        }
        return {
            participationId: p.id,
            eventId: p.event.id,
            title: p.event.title,
            date: p.event.date.toISOString(),
            location: p.event.location,
            joinedAt: p.joinedAt.toISOString(),
            wasteKg: Math.round(wasteKg * 100) / 100,
            impactScore,
            reliabilityScore: user?.reliabilityScore ?? 0,
            reliabilityContribution:
                Math.round((impactScore * ((user?.reliabilityScore ?? 0) / 100)) * 100) / 100,
            wasteTypeBreakdown: Object.entries(typeBreakdown).map(([name, kg]) => ({
                name,
                kg: Math.round(kg * 100) / 100,
            })),
            beforeImages: eventGalleries
                .filter((g) => g.type === "BEFORE")
                .slice(0, 4)
                .map((g) => ({ id: g.id, imageUrl: g.imageUrl, caption: g.caption })),
            afterImages: eventGalleries
                .filter((g) => g.type === "AFTER")
                .slice(0, 4)
                .map((g) => ({ id: g.id, imageUrl: g.imageUrl, caption: g.caption })),
        };
    });

    return <ImpactStatsClient data={eventImpactData} />;
}

