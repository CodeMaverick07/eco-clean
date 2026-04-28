"use server";

import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function uploadGalleryImage(formData: FormData) {
    const session = await auth();
    if (!session?.user?.id) return { error: "Not authenticated" };

    const eventId = formData.get("eventId") as string;
    const imageUrl = formData.get("imageUrl") as string;
    const caption = (formData.get("caption") as string) || null;
    const type = formData.get("type") as "BEFORE" | "DURING" | "AFTER";

    if (!eventId || !imageUrl || !type) {
        return { error: "Event ID, image URL, and type are required" };
    }

    // Verify user is a participant
    const participation = await prisma.eventParticipation.findUnique({
        where: { userId_eventId: { userId: session.user.id, eventId } },
    });

    if (!participation) {
        return { error: "You must be a participant of this event to upload photos" };
    }

    try {
        const event = await prisma.event.findUnique({
            where: { id: eventId },
            select: { organizerId: true },
        });
        const isOrganizer = event?.organizerId === session.user.id;
        const isAdmin = session.user.role === "ADMIN";

        await prisma.eventGallery.create({
            data: {
                eventId,
                uploadedById: session.user.id,
                imageUrl,
                caption,
                type,
                isApproved: isOrganizer || isAdmin,
            },
        });

        revalidatePath(`/events/${eventId}/gallery`);
        return {
            success: isOrganizer || isAdmin
                ? "Photo uploaded successfully!"
                : "Photo uploaded! It will be visible once approved by the organizer.",
        };
    } catch (error) {
        console.error("Gallery upload error:", error);
        return { error: "Failed to upload photo" };
    }
}
