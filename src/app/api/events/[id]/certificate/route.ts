import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function POST(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    const session = await auth();
    if (!session?.user?.id) {
        return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    try {
        const { certificateUrl } = await request.json();

        // Verify participation
        const participation = await prisma.eventParticipation.findUnique({
            where: {
                userId_eventId: { userId: session.user.id, eventId: params.id },
            },
        });

        if (!participation) {
            return NextResponse.json({ error: "Not a participant" }, { status: 403 });
        }

        // Upsert certificate
        const existing = await prisma.certificate.findFirst({
            where: { userId: session.user.id, eventId: params.id },
        });

        if (!existing) {
            await prisma.certificate.create({
                data: {
                    userId: session.user.id,
                    eventId: params.id,
                    certificateUrl: certificateUrl || "downloaded",
                },
            });
        }

        // Mark certificate as issued on participation
        await prisma.eventParticipation.update({
            where: { id: participation.id },
            data: { certificateIssued: true },
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Certificate save error:", error);
        return NextResponse.json({ error: "Failed to save certificate" }, { status: 500 });
    }
}
