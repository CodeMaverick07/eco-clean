import { google } from "@ai-sdk/google";
import { generateText } from "ai";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export async function POST(request: NextRequest) {
    const session = await auth();
    if (!session?.user?.id) {
        return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    try {
        const { eventName, location, date, wasteTypes, tone, contentType } = await request.json();

        if (!eventName || !contentType || !tone) {
            return NextResponse.json(
                { error: "eventName, contentType, and tone are required" },
                { status: 400 }
            );
        }

        const wasteList = Array.isArray(wasteTypes) && wasteTypes.length > 0
            ? wasteTypes.join(", ")
            : "general";

        const prompt =
            contentType === "Event Title"
                ? `You are naming an EcoClean community cleanup event.
Generate 5 short, catchy event title options based on:
- location: ${location || "not provided"}
- date/time: ${date || "not provided"}
- target waste: ${wasteList}

Return ONLY JSON in this exact format:
{"titles":["Title 1","Title 2","Title 3","Title 4","Title 5"]}`
                : `You are a content creator for EcoClean, an environmental cleanup platform.
Generate a ${contentType} for an event called '${eventName}'${date ? ` happening on ${date}` : ""}${location ? ` at ${location}` : ""}.
Focus on ${wasteList} waste. Tone should be ${tone}.
Include a call to action and relevant hashtags if it's a social media post.
Keep it under 150 words.`;

        const result = await generateText({
            model: google("gemini-2.5-flash"),
            prompt,
        });

        if (contentType === "Event Title") {
            try {
                const jsonMatch = result.text.match(/\{[\s\S]*\}/);
                if (jsonMatch) {
                    const parsed = JSON.parse(jsonMatch[0]);
                    const titles = Array.isArray(parsed.titles) ? parsed.titles : [];
                    return NextResponse.json({ titles });
                }
            } catch {
                // fall through
            }
            // fallback: split lines
            const titles = result.text
                .split("\n")
                .map((t) => t.replace(/^[\-\d\.\)\s]+/, "").trim())
                .filter(Boolean)
                .slice(0, 5);
            return NextResponse.json({ titles });
        }

        return NextResponse.json({ text: result.text });
    } catch (error) {
        console.error("Content generation error:", error);
        return NextResponse.json(
            { error: "Failed to generate content" },
            { status: 500 }
        );
    }
}
