import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { awardImpactPoints, evaluateBadges, logPoints, updateLeaderboard } from "@/lib/gamification";

export async function POST(request: NextRequest) {
    const session = await auth();
    if (!session?.user?.id) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const formData = await request.formData();
        const file = formData.get("file") as File | null;
        if (!file) {
            return NextResponse.json({ error: "PDF file is required." }, { status: 400 });
        }
        if (!file.name.toLowerCase().endsWith(".pdf")) {
            return NextResponse.json({ error: "Only PDF files are accepted." }, { status: 400 });
        }

        const idMatch = file.name.match(/ecoclean-cert-([a-z0-9]+)\.pdf$/i);
        if (!idMatch) {
            return NextResponse.json(
                { error: "Could not detect certificate ID from filename." },
                { status: 400 }
            );
        }
        const certificateId = idMatch[1];

        const certificate = await prisma.certificate.findUnique({
            where: { id: certificateId },
            include: { event: { select: { id: true } } },
        });
        if (!certificate) {
            return NextResponse.json({ error: "Certificate not found." }, { status: 404 });
        }
        if (certificate.userId !== session.user.id) {
            return NextResponse.json(
                { error: "This certificate does not belong to your account." },
                { status: 403 }
            );
        }

        const alreadyClaimed = await prisma.pointsLog.findFirst({
            where: {
                userId: session.user.id,
                reason: { contains: `event:${certificate.eventId}` },
            },
        });
        if (alreadyClaimed) {
            return NextResponse.json(
                { error: "Points already claimed for this certificate." },
                { status: 400 }
            );
        }

        const wasteReport = await prisma.wasteReport.findFirst({
            where: {
                userId: session.user.id,
                eventId: certificate.eventId,
                impactScore: { not: null },
            },
            orderBy: { validatedAt: "desc" },
        });
        if (!wasteReport?.impactScore) {
            return NextResponse.json(
                { error: "No impact score found for this certificate event." },
                { status: 400 }
            );
        }

        const pointsAwarded = awardImpactPoints(wasteReport.impactScore);
        const updatedUser = await prisma.user.update({
            where: { id: session.user.id },
            data: { points: { increment: pointsAwarded } },
            select: { points: true },
        });
        await logPoints(
            session.user.id,
            pointsAwarded,
            `Certificate submitted – Impact Score: ${wasteReport.impactScore} (event:${certificate.eventId})`
        );
        await updateLeaderboard(session.user.id);
        await evaluateBadges(session.user.id);
        try {
            if (process.env.NEXTAUTH_URL) {
                await fetch(`${process.env.NEXTAUTH_URL}/api/leaderboard/update`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ userId: session.user.id }),
                });
            }
        } catch {
            // non-blocking
        }

        return NextResponse.json({
            pointsAwarded,
            newTotal: updatedUser.points,
        });
    } catch (error) {
        console.error("Certificate claim error:", error);
        return NextResponse.json({ error: "Failed to claim certificate." }, { status: 500 });
    }
}

