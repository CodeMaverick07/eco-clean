import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET() {
    const session = await auth();
    if (!session?.user?.id || session.user.role !== "ADMIN") {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const reports = await prisma.abuseReport.findMany({
        orderBy: { createdAt: "desc" },
        take: 200,
        include: {
            reporter: { select: { id: true, name: true, email: true } },
            resolvedBy: { select: { id: true, name: true, email: true } },
        },
    });

    return NextResponse.json({ reports });
}

export async function PATCH(request: NextRequest) {
    const session = await auth();
    if (!session?.user?.id || session.user.role !== "ADMIN") {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    try {
        const { id, status } = await request.json();
        if (!id || (status !== "RESOLVED" && status !== "REJECTED")) {
            return NextResponse.json({ error: "id and valid status required" }, { status: 400 });
        }

        const updated = await prisma.abuseReport.update({
            where: { id },
            data: {
                status,
                resolvedAt: new Date(),
                resolvedById: session.user.id,
            },
        });

        return NextResponse.json({ success: true, report: updated });
    } catch (error) {
        console.error("Abuse report update error:", error);
        return NextResponse.json({ error: "Failed to update report" }, { status: 500 });
    }
}

