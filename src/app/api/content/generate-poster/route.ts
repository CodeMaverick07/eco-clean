import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";

const THEME_MAP: Record<string, string> = {
    "Green Nature": "lush greens, eco-friendly nature palette, botanical accents",
    "Ocean Blue": "ocean blues, clean water motifs, cool modern gradients",
    "Earthy Brown": "earthy browns and warm neutrals, soil and sustainability tone",
    "Vibrant Orange": "vibrant orange highlights, energetic campaign style, high contrast",
};

export async function POST(request: NextRequest) {
    const session = await auth();
    if (!session?.user?.id) {
        return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }
    if (session.user.role !== "ORGANIZER" && session.user.role !== "ADMIN") {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    if (!apiKey) {
        return NextResponse.json(
            { error: "GOOGLE_GENERATIVE_AI_API_KEY is not configured" },
            { status: 500 }
        );
    }

    try {
        const { title, dateTime, location, shortDescription, theme } = await request.json();
        if (!title || !dateTime || !location || !shortDescription || !theme) {
            return NextResponse.json(
                { error: "title, dateTime, location, shortDescription, and theme are required" },
                { status: 400 }
            );
        }

        const formattedDate = new Date(dateTime).toLocaleString("en-IN", {
            weekday: "short",
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });

        const themeStyle = THEME_MAP[theme] || THEME_MAP["Green Nature"];

        const prompt = [
            "Create a modern square event poster design for an environmental community cleanup campaign.",
            "Poster must look polished and social-media ready.",
            `Theme mood: ${theme} (${themeStyle}).`,
            "Layout instructions:",
            `- Large bold headline text: "${title}"`,
            `- Secondary text for date/time: "${formattedDate}"`,
            `- Secondary text for location: "${location}"`,
            `- Short callout text: "${shortDescription}"`,
            "- Include eco visuals: greenery, clean city/shoreline/park aesthetics, recycling and community volunteer symbolism.",
            "- Use clean typography hierarchy, modern spacing, and high readability.",
            "- Keep composition balanced with title clearly readable and not cropped.",
            "- Include subtle decorative icons/shapes that support sustainability messaging.",
            "- No brand logos, no watermarks, no gibberish text.",
        ].join("\n");

        // Gemini image generation (returns inline base64 image data)
        const geminiRes = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-preview-image-generation:generateContent?key=${apiKey}`,
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    contents: [
                        {
                            parts: [{ text: prompt }],
                        },
                    ],
                    generationConfig: {
                        responseModalities: ["TEXT", "IMAGE"],
                    },
                }),
            }
        );

        if (!geminiRes.ok) {
            const bodyText = await geminiRes.text();
            return NextResponse.json(
                { error: `Gemini poster generation failed: ${bodyText}` },
                { status: 500 }
            );
        }

        const geminiData = await geminiRes.json();
        const parts = geminiData?.candidates?.[0]?.content?.parts || [];
        const imagePart = parts.find((p: any) => p?.inlineData?.data);
        const base64 = imagePart?.inlineData?.data;
        const mimeType = imagePart?.inlineData?.mimeType || "image/png";
        const imageUrl = base64 ? `data:${mimeType};base64,${base64}` : null;
        if (!imageUrl) {
            return NextResponse.json(
                { error: "Poster generation failed. No image URL returned." },
                { status: 500 }
            );
        }

        return NextResponse.json({ imageUrl });
    } catch (error) {
        console.error("Poster generation error:", error);
        return NextResponse.json(
            { error: "Failed to generate poster" },
            { status: 500 }
        );
    }
}

