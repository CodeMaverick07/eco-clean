import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function POST(request: NextRequest) {
    const session = await auth();
    if (!session?.user?.id) {
        return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    try {
        const { targetType, targetId, reason } = await request.json();

        if (
            (targetType !== "USER" && targetType !== "EVENT") ||
            !targetId ||
            typeof reason !== "string" ||
            reason.trim().length < 10
        ) {
            return NextResponse.json(
                { error: "Invalid report. Please include a reason (min 10 characters)." },
                { status: 400 }
            );
        }

        await prisma.abuseReport.create({
            data: {
                reporterId: session.user.id,
                targetType,
                targetId,
                reason: reason.trim().slice(0, 2000),
            },
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Abuse report create error:", error);
        return NextResponse.json({ error: "Failed to submit report" }, { status: 500 });
    }
}

