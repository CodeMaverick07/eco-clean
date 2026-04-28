import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

async function assertCanManageGallery(userId: string, galleryId: string) {
    const gallery = await prisma.eventGallery.findUnique({
        where: { id: galleryId },
        include: { event: { select: { organizerId: true } } },
    });
    if (!gallery) return { ok: false as const, status: 404, error: "Photo not found" };

    const sessionUser = await prisma.user.findUnique({
        where: { id: userId },
        select: { role: true },
    });

    const isOrganizer = gallery.event.organizerId === userId;
    const isAdmin = sessionUser?.role === "ADMIN";

    if (!isOrganizer && !isAdmin) {
        return { ok: false as const, status: 403, error: "Forbidden" };
    }

    return { ok: true as const, gallery };
}

export async function PATCH(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    const session = await auth();
    if (!session?.user?.id) {
        return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const galleryId = params.id;

    try {
        const perm = await assertCanManageGallery(session.user.id, galleryId);
        if (!perm.ok) {
            return NextResponse.json({ error: perm.error }, { status: perm.status });
        }

        const body = await request.json();
        const { isApproved, type } = body as {
            isApproved?: unknown;
            type?: unknown;
        };

        const data: any = {};
        if (typeof isApproved === "boolean") data.isApproved = isApproved;
        if (type === "BEFORE" || type === "DURING" || type === "AFTER") data.type = type;

        if (Object.keys(data).length === 0) {
            return NextResponse.json({ error: "No valid fields to update" }, { status: 400 });
        }

        const updated = await prisma.eventGallery.update({
            where: { id: galleryId },
            data,
        });

        return NextResponse.json({ success: true, photo: updated });
    } catch (error) {
        console.error("Gallery update error:", error);
        return NextResponse.json({ error: "Failed to update photo" }, { status: 500 });
    }
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    const session = await auth();
    if (!session?.user?.id) {
        return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const galleryId = params.id;

    try {
        const perm = await assertCanManageGallery(session.user.id, galleryId);
        if (!perm.ok) {
            return NextResponse.json({ error: perm.error }, { status: perm.status });
        }

        await prisma.eventGallery.delete({ where: { id: galleryId } });
        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Gallery delete error:", error);
        return NextResponse.json({ error: "Failed to delete photo" }, { status: 500 });
    }
}

