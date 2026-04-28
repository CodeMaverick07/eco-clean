import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { hashImage } from "@/lib/imageHash";
import { recomputeVolunteerReliabilityScore } from "@/lib/reputation";
import exifr from "exifr";
import { computeDHashFromDataUrl, hammingDistanceHex64 } from "@/lib/imageDhash";

const MAX_WASTE_REPORTS_PER_USER_PER_EVENT = 1;
const EVENT_SUBMISSION_WINDOW_HOURS_BEFORE = 12;
const EVENT_SUBMISSION_WINDOW_HOURS_AFTER = 12;
const MAX_METADATA_TIME_SKEW_HOURS = 6;
const MAX_METADATA_DISTANCE_KM = 5;
const DHASH_NEAR_DUPLICATE_THRESHOLD = 6; // <= 6 bits difference considered near-duplicate

export async function POST(request: Request) {
    const session = await auth();
    if (!session?.user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const body = await request.json();
        const { reportId, imageBase64, eventId } = body;

        if (!reportId || !imageBase64 || !eventId) {
            return NextResponse.json(
                { error: "Missing required fields" },
                { status: 400 }
            );
        }

        let fraudScore = 0;
        const issues: string[] = [];

        // ── Check 1: Duplicate image hash ──
        const imageHashValue = hashImage(imageBase64);
        let imagePHash: string | null = null;

        const duplicateReport = await prisma.wasteReport.findFirst({
            where: {
                imageHash: imageHashValue,
                id: { not: reportId },
            },
        });

        if (duplicateReport) {
            fraudScore += 0.5;
            issues.push("Duplicate image detected — this image was submitted before");
        }

        // ── Check 2: Event timing validation ──
        const event = await prisma.event.findUnique({
            where: { id: eventId },
        });

        if (event) {
            const now = new Date();
            const eventDate = new Date(event.date);
            const windowStart = new Date(eventDate);
            windowStart.setHours(windowStart.getHours() - EVENT_SUBMISSION_WINDOW_HOURS_BEFORE);
            const windowEnd = new Date(eventDate);
            windowEnd.setHours(windowEnd.getHours() + EVENT_SUBMISSION_WINDOW_HOURS_AFTER);

            if (now < windowStart || now > windowEnd) {
                fraudScore += 0.4;
                issues.push("Report submitted outside the event time window");
            }

            // ── Advanced: EXIF timestamp + GPS match ──
            let metadataCapturedAt: Date | null = null;
            let metadataLat: number | null = null;
            let metadataLng: number | null = null;
            try {
                const base64 = imageBase64.includes(",") ? imageBase64.split(",")[1] : imageBase64;
                const buf = Buffer.from(base64, "base64");
                const exif: any = await exifr.parse(buf, {
                    gps: true,
                    tiff: true,
                    exif: true,
                    pick: ["DateTimeOriginal", "CreateDate", "ModifyDate", "latitude", "longitude"],
                });

                const captured =
                    exif?.DateTimeOriginal || exif?.CreateDate || exif?.ModifyDate || null;
                metadataCapturedAt = captured instanceof Date ? captured : null;
                metadataLat = typeof exif?.latitude === "number" ? exif.latitude : null;
                metadataLng = typeof exif?.longitude === "number" ? exif.longitude : null;

                if (metadataCapturedAt) {
                    const diffHours =
                        Math.abs(now.getTime() - metadataCapturedAt.getTime()) /
                        (1000 * 60 * 60);
                    if (diffHours > MAX_METADATA_TIME_SKEW_HOURS) {
                        fraudScore += 0.2;
                        issues.push("Image timestamp metadata is far from submission time");
                    }
                }

                if (metadataLat !== null && metadataLng !== null) {
                    // rough distance using haversine from event coords
                    const R = 6371;
                    const dLat = ((metadataLat - event.latitude) * Math.PI) / 180;
                    const dLon = ((metadataLng - event.longitude) * Math.PI) / 180;
                    const a =
                        Math.sin(dLat / 2) ** 2 +
                        Math.cos((event.latitude * Math.PI) / 180) *
                            Math.cos((metadataLat * Math.PI) / 180) *
                            Math.sin(dLon / 2) ** 2;
                    const distKm = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
                    if (distKm > MAX_METADATA_DISTANCE_KM) {
                        fraudScore += 0.3;
                        issues.push("Image GPS metadata does not match event location");
                    }
                }
            } catch {
                // EXIF may be missing; not necessarily fraud
            }

            // Persist any extracted metadata (best-effort)
            if (metadataCapturedAt || metadataLat !== null || metadataLng !== null) {
                await prisma.wasteReport.update({
                    where: { id: reportId },
                    data: {
                        ...(metadataCapturedAt ? { metadataCapturedAt } : {}),
                        ...(metadataLat !== null ? { metadataLat } : {}),
                        ...(metadataLng !== null ? { metadataLng } : {}),
                    },
                });
            }
        } else {
            fraudScore += 0.4;
            issues.push("Associated event not found");
        }

        // ── Check 3: User participation validation ──
        const participation = await prisma.eventParticipation.findUnique({
            where: {
                userId_eventId: {
                    userId: session.user.id,
                    eventId,
                },
            },
        });

        if (!participation) {
            fraudScore += 0.3;
            issues.push("User is not registered as a participant in this event");
        }

        // ── Check 4: Max submissions per user per event ──
        const userEventReports = await prisma.wasteReport.count({
            where: {
                eventId,
                userId: session.user.id,
                id: { not: reportId },
            },
        });
        if (userEventReports >= MAX_WASTE_REPORTS_PER_USER_PER_EVENT) {
            fraudScore += 0.6;
            issues.push("Maximum waste photo submissions reached for this event");
        }

        // ── Advanced: near-duplicate detection within the same event (perceptual hash) ──
        try {
            imagePHash = await computeDHashFromDataUrl(imageBase64);
            const existing = await prisma.wasteReport.findMany({
                where: { eventId, id: { not: reportId }, imagePHash: { not: null } },
                select: { id: true, imagePHash: true },
                take: 300,
            });
            const nearDup = existing.find((r) =>
                r.imagePHash ? hammingDistanceHex64(imagePHash!, r.imagePHash) <= DHASH_NEAR_DUPLICATE_THRESHOLD : false
            );
            if (nearDup) {
                fraudScore += 0.4;
                issues.push("Near-duplicate image detected in this event");
            }
        } catch {
            // ignore
        }

        // Clamp fraud score to 0-1
        fraudScore = Math.min(fraudScore, 1);
        const isValid = fraudScore < 0.3;
        const isSuspicious = fraudScore >= 0.3;

        // ── Update the WasteReport ──
        await prisma.wasteReport.update({
            where: { id: reportId },
            data: {
                imageHash: imageHashValue,
                ...(imagePHash ? { imagePHash } : {}),
                isValid,
                fraudScore,
                isSuspicious,
                suspiciousReasons: issues,
                validatedAt: new Date(),
            },
        });

        // If valid, award points to user
        if (isValid) {
            const report = await prisma.wasteReport.findUnique({
                where: { id: reportId },
            });
            if (report) {
                const pointsToAward = Math.round(report.weightKg * 10);
                await prisma.user.update({
                    where: { id: session.user.id },
                    data: { points: { increment: pointsToAward } },
                });
            }
        }

        await Promise.allSettled([recomputeVolunteerReliabilityScore(session.user.id)]);

        return NextResponse.json({
            isValid,
            fraudScore,
            issues,
            imageHash: imageHashValue,
        });
    } catch (error) {
        console.error("Validation error:", error);
        return NextResponse.json(
            { error: "Validation failed" },
            { status: 500 }
        );
    }
}
