import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import { Sparkles } from "lucide-react";
import ContentClient from "./ContentClient";

export default async function ContentPage() {
    const session = await auth();
    if (!session?.user?.id) redirect("/login");

    // Role check — only ORGANIZER or ADMIN
    if (session.user.role !== "ORGANIZER" && session.user.role !== "ADMIN") {
        redirect("/dashboard");
    }

    const latestEvent = await prisma.event.findFirst({
        where: { organizerId: session.user.id },
        orderBy: { date: "desc" },
        select: { title: true, location: true, date: true, description: true },
    });

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
                    <Sparkles size={24} className="text-purple-500" />
                    AI Content Generator
                </h1>
                <p className="text-sm text-gray-500 mt-1">
                    Generate engaging content for your cleanup events using AI
                </p>
            </div>
            <ContentClient
                initialEvent={
                    latestEvent
                        ? {
                            title: latestEvent.title,
                            location: latestEvent.location,
                            date: latestEvent.date.toISOString(),
                            description: latestEvent.description,
                        }
                        : null
                }
            />
        </div>
    );
}
