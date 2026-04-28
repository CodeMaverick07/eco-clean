import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function POST(request: NextRequest) {
    const session = await auth();
    if (!session?.user?.id) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (session.user.role !== "ORGANIZER" && session.user.role !== "ADMIN") {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { rewardKey } = await request.json();
    if (!rewardKey) {
        return NextResponse.json({ error: "rewardKey is required" }, { status: 400 });
    }

    const [reward, user] = await Promise.all([
        prisma.rewardCatalog.findUnique({ where: { key: rewardKey } }),
        prisma.user.findUnique({ where: { id: session.user.id }, select: { points: true } }),
    ]);

    if (!reward || !reward.isActive) {
        return NextResponse.json({ error: "Reward not found" }, { status: 404 });
    }
    if ((user?.points || 0) < reward.requiredPoints) {
        return NextResponse.json({ error: "Not enough points to redeem this reward" }, { status: 400 });
    }

    try {
        const redemption = await prisma.rewardRedemption.upsert({
            where: { organizerId_rewardKey: { organizerId: session.user.id, rewardKey } },
            update: { status: "PENDING" },
            create: { organizerId: session.user.id, rewardKey, status: "PENDING" },
        });
        return NextResponse.json({ success: true, redemption });
    } catch (error) {
        console.error("Redeem reward error:", error);
        return NextResponse.json({ error: "Failed to redeem reward" }, { status: 500 });
    }
}

