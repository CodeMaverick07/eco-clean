import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import {
    updateLeaderboard,
    evaluateBadges,
    calculatePoints,
    logPoints,
} from "@/lib/gamification";

export async function POST(request: Request) {
    const session = await auth();
    if (!session?.user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const body = await request.json();
        const { userId, reportId } = body;

        // Only allow admin/self to trigger
        const targetUserId = userId || session.user.id;

        if (reportId) {
            // Triggered after a waste report was validated
            const report = await prisma.wasteReport.findUnique({
                where: { id: reportId },
            });

            if (report && report.isValid) {
                const points = calculatePoints(report.weightKg, true);

                await prisma.user.update({
                    where: { id: targetUserId },
                    data: { points: { increment: points } },
                });

                await logPoints(
                    targetUserId,
                    points,
                    `Waste report validated — ${report.weightKg} kg collected`
                );
            }
        }

        // Update leaderboard and badges
        await updateLeaderboard(targetUserId);
        const badges = await evaluateBadges(targetUserId);

        return NextResponse.json({
            success: true,
            badges,
        });
    } catch (error) {
        console.error("Leaderboard update error:", error);
        return NextResponse.json(
            { error: "Update failed" },
            { status: 500 }
        );
    }
}
