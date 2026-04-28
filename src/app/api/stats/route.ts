import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export const revalidate = 60; // Cache for 60 seconds

export async function GET() {
    try {
        // ─── Overall aggregates ───
        const [wasteAgg, eventCount, volunteerCount, co2Factor] = await Promise.all([
            prisma.wasteReport.aggregate({
                _sum: { weightKg: true },
                where: { isValid: true },
            }),
            prisma.event.count(),
            prisma.user.count({ where: { role: "VOLUNTEER" } }),
            // CO2 estimate: ~2.5 kg CO2 saved per kg waste recycled (rough EPA estimate)
            Promise.resolve(2.5),
        ]);

        const totalWasteKg = Math.round(wasteAgg._sum.weightKg ?? 0);
        const co2Saved = Math.round(totalWasteKg * co2Factor);

        // ─── Waste type breakdown (for pie chart) ───
        // detectedWasteTypes is String[], we flatten and count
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

        // ─── Monthly waste collection (last 12 months, for bar chart) ───
        const now = new Date();
        const twelveMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 11, 1);

        const monthlyReports = await prisma.wasteReport.findMany({
            where: {
                isValid: true,
                createdAt: { gte: twelveMonthsAgo },
            },
            select: { createdAt: true, weightKg: true },
        });

        const monthlyData: Record<string, number> = {};
        // Pre-fill 12 months
        for (let i = 0; i < 12; i++) {
            const d = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1);
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
            monthlyData[key] = 0;
        }

        for (const r of monthlyReports) {
            const d = new Date(r.createdAt);
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
            if (key in monthlyData) {
                monthlyData[key] += r.weightKg;
            }
        }

        const monthlyWaste = Object.entries(monthlyData).map(([month, kg]) => ({
            month: formatMonth(month),
            kg: Math.round(kg * 10) / 10,
        }));

        // ─── Top 5 events by impact ───
        const topEvents = await prisma.event.findMany({
            select: {
                id: true,
                title: true,
                date: true,
                location: true,
                wasteReports: {
                    where: { isValid: true },
                    select: { weightKg: true },
                },
                _count: { select: { participants: true } },
            },
            take: 50, // Fetch more then sort by waste
        });

        const topEventsByImpact = topEvents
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

        // ─── Top 5 cities by cleanup activity ───
        const allEvents = await prisma.event.findMany({
            select: {
                location: true,
                wasteReports: {
                    where: { isValid: true },
                    select: { weightKg: true },
                },
                _count: { select: { participants: true } },
            },
        });

        const cityMap: Record<string, { events: number; wasteKg: number; volunteers: number }> = {};
        for (const e of allEvents) {
            // Extract city name (last part of location, or entire string)
            const city = e.location.split(",").pop()?.trim() || e.location;
            if (!cityMap[city]) cityMap[city] = { events: 0, wasteKg: 0, volunteers: 0 };
            cityMap[city].events += 1;
            cityMap[city].wasteKg += e.wasteReports.reduce((s, r) => s + r.weightKg, 0);
            cityMap[city].volunteers += e._count.participants;
        }

        const topCities = Object.entries(cityMap)
            .map(([city, data]) => ({
                city,
                events: data.events,
                wasteKg: Math.round(data.wasteKg * 10) / 10,
                volunteers: data.volunteers,
            }))
            .sort((a, b) => b.wasteKg - a.wasteKg)
            .slice(0, 5);

        return NextResponse.json({
            totalWasteKg,
            totalEvents: eventCount,
            totalVolunteers: volunteerCount,
            co2Saved,
            wasteBreakdown,
            monthlyWaste,
            topEvents: topEventsByImpact,
            topCities,
        });
    } catch (error) {
        console.error("Stats API error:", error);
        return NextResponse.json({ error: "Failed to load stats" }, { status: 500 });
    }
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

function formatMonth(ym: string): string {
    const [year, month] = ym.split("-");
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return `${months[parseInt(month) - 1]} ${year.slice(2)}`;
}
