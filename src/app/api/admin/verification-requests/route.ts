import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET() {
    const session = await auth();
    if (!session?.user?.id || session.user.role !== "ADMIN") {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const requests = await prisma.organizerProfile.findMany({
        where: { verificationRequested: true, isVerified: false },
        include: {
            user: { select: { id: true, name: true, email: true, image: true, createdAt: true } },
        },
        orderBy: { verificationRequestedAt: "desc" },
        take: 200,
    });

    return NextResponse.json({
        requests: requests.map((r) => ({
            userId: r.userId,
            name: r.user.name,
            email: r.user.email,
            image: r.user.image,
            requestedAt: r.verificationRequestedAt,
            trustScore: r.trustScore,
        })),
    });
}

export async function POST(request: NextRequest) {
    const session = await auth();
    if (!session?.user?.id || session.user.role !== "ADMIN") {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    try {
        const { userId, approve } = await request.json();
        if (!userId || typeof approve !== "boolean") {
            return NextResponse.json({ error: "userId and approve are required" }, { status: 400 });
        }

        await prisma.organizerProfile.upsert({
            where: { userId },
            update: {
                isVerified: approve,
                verificationRequested: false,
                verificationRequestedAt: null,
            },
            create: {
                userId,
                isVerified: approve,
                verificationRequested: false,
            },
        });

        return NextResponse.json({ success: true, approved: approve });
    } catch (error) {
        console.error("Handle verification request error:", error);
        return NextResponse.json({ error: "Failed to update request" }, { status: 500 });
    }
}

