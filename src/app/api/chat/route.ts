import { google } from "@ai-sdk/google";
import { streamText } from "ai";
import prisma from "@/lib/prisma";

export const runtime = "nodejs";

const SYSTEM_PROMPT = `You are EcoClean's friendly support assistant. You help volunteers with:

1. **Cleanup Procedures** — How to organise or participate in cleanups
2. **Waste Segregation** — Identifying and sorting plastic, glass, metal, organic, e-waste, hazardous waste
3. **Safety Measures** — Handling sharp objects, chemical containers, biohazard materials; PPE recommendations
4. **Platform Help** — How to use the EcoClean app: uploading waste reports, joining events, viewing the leaderboard, earning badges & points
5. **Event Participation** — Finding events, joining as volunteer or organizer, leaving feedback

Guidelines:
- Keep responses SHORT (2-4 sentences) and actionable
- Use bullet points for lists
- Include relevant emojis for friendliness
- If asked questions unrelated to EcoClean, environmental topics, or waste management, politely redirect: "I'm best at helping with EcoClean and waste management topics! 🌱 Try asking me about cleanup procedures, waste sorting, or how to use the platform."
- Never provide medical advice beyond "seek professional help"`;

function haversineDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number) {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos((lat1 * Math.PI) / 180) *
            Math.cos((lat2 * Math.PI) / 180) *
            Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function POST(request: Request) {
    try {
        const { messages, userLat, userLng } = await request.json();

        // Lightweight context injection: if user shares location, provide nearby events summary.
        let eventsContext = "";
        if (typeof userLat === "number" && typeof userLng === "number") {
            const upcoming = await prisma.event.findMany({
                where: { status: { in: ["UPCOMING", "ONGOING"] } },
                select: { id: true, title: true, location: true, date: true, latitude: true, longitude: true },
                take: 60,
                orderBy: { date: "asc" },
            });
            const withDist = upcoming
                .map((e) => ({
                    ...e,
                    distanceKm: haversineDistanceKm(userLat, userLng, e.latitude, e.longitude),
                }))
                .sort((a, b) => a.distanceKm - b.distanceKm)
                .slice(0, 5);

            if (withDist.length > 0) {
                eventsContext =
                    "\n\nNEARBY_EVENTS_CONTEXT:\n" +
                    withDist
                        .map((e) => {
                            const d = new Date(e.date);
                            return `- ${e.title} (${e.distanceKm.toFixed(1)} km) on ${d.toDateString()} at ${e.location} → /events/${e.id}`;
                        })
                        .join("\n");
            }
        }

        const result = await streamText({
            model: google("gemini-2.5-flash"),
            system: SYSTEM_PROMPT + eventsContext,
            messages,
        });

        return result.toDataStreamResponse();
    } catch (error) {
        console.error("Chat API error:", error);
        return new Response(
            JSON.stringify({ error: "Failed to process chat request" }),
            { status: 500, headers: { "Content-Type": "application/json" } }
        );
    }
}
