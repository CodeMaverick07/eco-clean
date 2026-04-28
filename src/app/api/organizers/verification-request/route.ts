import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function POST() {
    const session = await auth();
    if (!session?.user?.id) {
        return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }
    if (session.user.role !== "ORGANIZER" && session.user.role !== "ADMIN") {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    try {
        const now = new Date();
        await prisma.organizerProfile.upsert({
            where: { userId: session.user.id },
            update: { verificationRequested: true, verificationRequestedAt: now },
            create: {
                userId: session.user.id,
                verificationRequested: true,
                verificationRequestedAt: now,
            },
        });
        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Verification request error:", error);
        return NextResponse.json({ error: "Failed to request verification" }, { status: 500 });
    }
}

