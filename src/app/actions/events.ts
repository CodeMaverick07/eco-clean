"use server";

import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function joinEvent(eventId: string) {
    const session = await auth();
    if (!session?.user) return { error: "Not authenticated" };

    try {
        const targetEvent = await prisma.event.findUnique({
            where: { id: eventId },
            select: { id: true, status: true },
        });
        if (!targetEvent) return { error: "Event not found" };

        const existing = await prisma.eventParticipation.findUnique({
            where: {
                userId_eventId: {
                    userId: session.user.id,
                    eventId,
                },
            },
        });

        if (existing) return { error: "You have already joined this event" };

        // Guard: allow multiple upcoming joins, but only one active ongoing participation.
        if (targetEvent.status === "ONGOING") {
            const activeOngoing = await prisma.eventParticipation.findFirst({
                where: {
                    userId: session.user.id,
                    event: { status: "ONGOING" },
                },
                select: { eventId: true },
            });
            if (activeOngoing) {
                return {
                    error:
                        "You are already participating in an ongoing event. Please complete it before joining another.",
                };
            }
        }

        await prisma.eventParticipation.create({
            data: {
                userId: session.user.id,
                eventId,
            },
        });

        revalidatePath(`/events/${eventId}`);
        revalidatePath("/events");
        return { success: "Successfully joined the event!" };
    } catch (error) {
        console.error("Join event error:", error);
        return { error: "Something went wrong" };
    }
}

export async function createEvent(formData: FormData) {
    const session = await auth();
    if (!session?.user) return { error: "Not authenticated" };
    if (session.user.role !== "ORGANIZER" && session.user.role !== "ADMIN") {
        return { error: "Only organizers can create events" };
    }

    const title = formData.get("title") as string;
    const description = formData.get("description") as string;
    const location = formData.get("location") as string;
    const latitude = parseFloat(formData.get("latitude") as string);
    const longitude = parseFloat(formData.get("longitude") as string);
    const date = formData.get("date") as string;
    const wasteGoalKg = parseFloat(formData.get("wasteGoalKg") as string);
    const coverImage = formData.get("coverImage") as string;

    if (!title || !description || !location || !date || isNaN(wasteGoalKg)) {
        return { error: "Please fill in all required fields" };
    }

    try {
        const event = await prisma.event.create({
            data: {
                title,
                description,
                location,
                latitude: isNaN(latitude) ? 0 : latitude,
                longitude: isNaN(longitude) ? 0 : longitude,
                date: new Date(date),
                wasteGoalKg,
                coverImage: coverImage || null,
                organizerId: session.user.id,
            },
        });

        // Increment organizer's totalEventsOrganized
        await prisma.organizerProfile.update({
            where: { userId: session.user.id },
            data: { totalEventsOrganized: { increment: 1 } },
        }).catch(() => {
            // Profile may not exist yet for admin users
        });

        revalidatePath("/events");
        return { success: "Event created successfully!", eventId: event.id };
    } catch (error) {
        console.error("Create event error:", error);
        return { error: "Something went wrong" };
    }
}
