import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { awardImpactPoints, evaluateBadges, logPoints, updateLeaderboard } from "@/lib/gamification";

function extractBase64Data(input: string) {
    if (!input) return "";
    return input.includes(",") ? input.split(",")[1] : input;
}

export async function POST(request: NextRequest) {
    const session = await auth();
    if (!session?.user?.id) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const body = await request.json();
        const { beforeImageUrl, afterImageUrl, eventId } = body as {
            beforeImageUrl?: string;
            afterImageUrl?: string;
            eventId?: string;
            userId?: string;
        };

        if (!beforeImageUrl || !afterImageUrl || !eventId) {
            return NextResponse.json(
                { error: "beforeImageUrl, afterImageUrl and eventId are required" },
                { status: 400 }
            );
        }

        const event = await prisma.event.findUnique({
            where: { id: eventId },
            select: { id: true, title: true, date: true, location: true },
        });
        if (!event) {
            return NextResponse.json({ error: "Event not found" }, { status: 404 });
        }

        const participation = await prisma.eventParticipation.findUnique({
            where: { userId_eventId: { userId: session.user.id, eventId } },
        });
        if (!participation) {
            return NextResponse.json({ error: "Not a participant of this event." }, { status: 403 });
        }

        const geminiApiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
        if (!geminiApiKey) {
            return NextResponse.json(
                { error: "GOOGLE_GENERATIVE_AI_API_KEY is not configured" },
                { status: 500 }
            );
        }

        const verificationPrompt = `You are validating a cleanup contribution report.
Analyze the BEFORE and AFTER images.
Rules:
1) BEFORE should show a dirty/waste-filled area.
2) AFTER should show the same area visibly cleaner.
3) Determine if the contribution is legitimate.
4) Estimate waste removed in kilograms.
Return ONLY valid JSON:
{"isLegitimate":true,"reason":"short reason","estimatedWasteKg":2.5,"impactScore":45}
impactScore must be between 0 and 100.`;

        const geminiRes = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiApiKey}`,
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    contents: [
                        {
                            parts: [
                                { text: verificationPrompt },
                                {
                                    inlineData: {
                                        mimeType: "image/jpeg",
                                        data: extractBase64Data(beforeImageUrl),
                                    },
                                },
                                {
                                    inlineData: {
                                        mimeType: "image/jpeg",
                                        data: extractBase64Data(afterImageUrl),
                                    },
                                },
                            ],
                        },
                    ],
                    generationConfig: { temperature: 0.1, maxOutputTokens: 300 },
                }),
            }
        );

        if (!geminiRes.ok) {
            const bodyText = await geminiRes.text();
            return NextResponse.json(
                { error: `Gemini verification failed: ${bodyText}` },
                { status: 500 }
            );
        }

        const geminiData = await geminiRes.json();
        const text = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || "";
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
            return NextResponse.json(
                { error: "Could not parse verification result from AI." },
                { status: 500 }
            );
        }

        const parsed = JSON.parse(jsonMatch[0]) as {
            isLegitimate: boolean;
            reason: string;
            estimatedWasteKg: number;
            impactScore: number;
        };

        const estimatedWasteKg = Math.max(0, Number(parsed.estimatedWasteKg || 0));
        const computedImpact = Math.min(100, estimatedWasteKg * 10 + 20);
        const impactScore = Math.max(0, Math.min(100, Number(parsed.impactScore ?? computedImpact)));

        if (!parsed.isLegitimate) {
            return NextResponse.json(
                {
                    isLegitimate: false,
                    reason: parsed.reason || "AI could not verify that cleanup is legitimate.",
                },
                { status: 400 }
            );
        }

        const existing = await prisma.wasteReport.findFirst({
            where: { userId: session.user.id, eventId },
            orderBy: { createdAt: "desc" },
        });

        const report = existing
            ? await prisma.wasteReport.update({
                where: { id: existing.id },
                data: {
                    imageUrl: afterImageUrl,
                    detectedWasteTypes: ["ai-verified-cleanup"],
                    weightKg: estimatedWasteKg,
                    isValid: true,
                    validatedAt: new Date(),
                    impactScore,
                    fraudScore: 0,
                    isSuspicious: false,
                    suspiciousReasons: [],
                },
            })
            : await prisma.wasteReport.create({
                data: {
                    eventId,
                    userId: session.user.id,
                    imageUrl: afterImageUrl,
                    detectedWasteTypes: ["ai-verified-cleanup"],
                    weightKg: estimatedWasteKg,
                    isValid: true,
                    validatedAt: new Date(),
                    impactScore,
                },
            });

        const certificate = await prisma.certificate.create({
            data: {
                userId: session.user.id,
                eventId,
                certificateUrl: `${process.env.NEXTAUTH_URL || ""}/verify-certificate/temp-${Date.now()}`,
            },
        });

        const verifyUrl = `${process.env.NEXTAUTH_URL || ""}/verify-certificate/${certificate.id}`;
        await prisma.certificate.update({
            where: { id: certificate.id },
            data: { certificateUrl: verifyUrl },
        });

        const points = awardImpactPoints(impactScore);
        await prisma.user.update({
            where: { id: session.user.id },
            data: { points: { increment: points } },
        });
        await logPoints(
            session.user.id,
            points,
            `Impact report verified – Score: ${impactScore} (event:${eventId})`
        );
        await updateLeaderboard(session.user.id);
        await evaluateBadges(session.user.id);
        try {
            if (process.env.NEXTAUTH_URL) {
                await fetch(`${process.env.NEXTAUTH_URL}/api/leaderboard/update`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ userId: session.user.id }),
                });
            }
        } catch {
            // non-blocking
        }

        return NextResponse.json({
            isLegitimate: true,
            reason: parsed.reason || "Contribution verified.",
            estimatedWasteKg,
            impactScore,
            certificateId: certificate.id,
            certificateUrl: verifyUrl,
            pointsAwarded: points,
            reportId: report.id,
        });
    } catch (error) {
        console.error("Contribution verify error:", error);
        return NextResponse.json(
            { error: "Failed to verify contribution" },
            { status: 500 }
        );
    }
}

