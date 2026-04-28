import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function POST(request: NextRequest) {
    const session = await auth();
    if (!session?.user?.id || session.user.role !== "ADMIN") {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    try {
        const { userId, verified } = await request.json();

        if (!userId || typeof verified !== "boolean") {
            return NextResponse.json({ error: "userId and verified are required" }, { status: 400 });
        }

        // Upsert organizer profile
        await prisma.organizerProfile.upsert({
            where: { userId },
            update: { isVerified: verified },
            create: {
                userId,
                isVerified: verified,
            },
        });

        return NextResponse.json({ success: true, verified });
    } catch (error) {
        console.error("Verify organizer error:", error);
        return NextResponse.json({ error: "Failed to update" }, { status: 500 });
    }
}
