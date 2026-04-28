"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function getUserCertificates() {
    const session = await auth();
    if (!session?.user?.id) {
        throw new Error("Unauthorized");
    }

    try {
        const certificates = await prisma.eventParticipation.findMany({
            where: {
                userId: session.user.id,
                certificateIssued: true,
            },
            include: {
                event: {
                    select: {
                        title: true,
                        date: true,
                        location: true,
                        organizer: {
                            select: {
                                name: true,
                            }
                        }
                    },
                },
            },
            orderBy: {
                event: {
                    date: "desc",
                },
            },
        });

        return { success: true, data: certificates };
    } catch (error) {
        console.error("Failed to fetch certificates:", error);
        return { success: false, error: "Failed to load certificates" };
    }
}

export async function generateCertificate(participationId: string) {
    const session = await auth();
    if (!session?.user?.id) {
        throw new Error("Unauthorized");
    }

    // In a real app, this would generate a PDF and upload to blob storage
    // For now, we just verify the participation exists and is completed
    const participation = await prisma.eventParticipation.findUnique({
        where: { id: participationId },
        include: { event: true },
    });

    if (!participation || participation.userId !== session.user.id) {
        throw new Error("Participation not found");
    }

    if (participation.event.status !== "COMPLETED") {
        throw new Error("Event is not completed yet");
    }

    return { success: true, url: `/certificates/${participationId}.pdf` };
}
