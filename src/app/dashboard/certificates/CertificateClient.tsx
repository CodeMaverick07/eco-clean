"use client";

import { useState } from "react";
import { format } from "date-fns";
import { Download, Award, Calendar, MapPin, Loader2, CheckCircle2 } from "lucide-react";
import jsPDF from "jspdf";

interface EventData {
    id: string;
    title: string;
    date: string;
    location: string;
    status: string;
    organizerName: string;
    wasteKg: number;
    pointsEarned: number;
    certificateIssued: boolean;
    certificateUrl: string | null;
}

interface Props {
    events: EventData[];
    userName: string;
}

export default function CertificateClient({ events, userName }: Props) {
    const [generating, setGenerating] = useState<string | null>(null);
    const [generated, setGenerated] = useState<Set<string>>(new Set());

    async function generateCertificate(event: EventData) {
        setGenerating(event.id);

        try {
            const doc = new jsPDF({
                orientation: "landscape",
                unit: "mm",
                format: "a4",
            });

            const W = 297;
            const H = 210;

            // ─── Background ───
            doc.setFillColor(255, 255, 255);
            doc.rect(0, 0, W, H, "F");

            // ─── Decorative border ───
            doc.setDrawColor(34, 197, 94); // green-500
            doc.setLineWidth(3);
            doc.rect(8, 8, W - 16, H - 16);

            doc.setDrawColor(16, 185, 129); // emerald-500
            doc.setLineWidth(0.5);
            doc.rect(12, 12, W - 24, H - 24);

            // ─── Corner decorations ───
            const corners = [
                [16, 16],
                [W - 20, 16],
                [16, H - 20],
                [W - 20, H - 20],
            ];
            doc.setFillColor(34, 197, 94);
            corners.forEach(([x, y]) => {
                doc.circle(x, y, 2, "F");
            });

            // ─── Top accent line ───
            doc.setFillColor(34, 197, 94);
            doc.rect(W / 2 - 40, 20, 80, 1.5, "F");

            // ─── Logo / Org Name ───
            doc.setFont("helvetica", "bold");
            doc.setFontSize(14);
            doc.setTextColor(16, 185, 129);
            doc.text("🌿 ECOCLEAN", W / 2, 32, { align: "center" });

            // ─── Title ───
            doc.setFontSize(32);
            doc.setTextColor(31, 41, 55);
            doc.text("Certificate of Participation", W / 2, 52, { align: "center" });

            // ─── Divider ───
            doc.setFillColor(229, 231, 235);
            doc.rect(W / 2 - 50, 58, 100, 0.5, "F");

            // ─── Presented to ───
            doc.setFont("helvetica", "normal");
            doc.setFontSize(12);
            doc.setTextColor(107, 114, 128);
            doc.text("This certificate is proudly presented to", W / 2, 72, { align: "center" });

            // ─── Volunteer Name ───
            doc.setFont("helvetica", "bold");
            doc.setFontSize(28);
            doc.setTextColor(34, 197, 94);
            doc.text(userName, W / 2, 88, { align: "center" });

            // ─── Underline ───
            const nameWidth = doc.getTextWidth(userName);
            doc.setDrawColor(34, 197, 94);
            doc.setLineWidth(0.5);
            doc.line(W / 2 - nameWidth / 2, 91, W / 2 + nameWidth / 2, 91);

            // ─── Description ───
            doc.setFont("helvetica", "normal");
            doc.setFontSize(11);
            doc.setTextColor(75, 85, 99);
            doc.text(
                "for outstanding contribution and active participation in the community cleanup event:",
                W / 2,
                104,
                { align: "center" }
            );

            // ─── Event Title ───
            doc.setFont("helvetica", "bold");
            doc.setFontSize(18);
            doc.setTextColor(31, 41, 55);
            doc.text(`"${event.title}"`, W / 2, 118, { align: "center" });

            // ─── Details ───
            doc.setFont("helvetica", "normal");
            doc.setFontSize(10);
            doc.setTextColor(107, 114, 128);

            const eventDate = format(new Date(event.date), "MMMM d, yyyy");
            doc.text(`Date: ${eventDate}`, W / 2 - 40, 132);
            doc.text(`Location: ${event.location}`, W / 2 - 40, 140);
            if (event.wasteKg > 0) {
                doc.text(`Waste Contributed: ${event.wasteKg.toFixed(1)} kg`, W / 2 - 40, 148);
            }

            // ─── Seal ───
            doc.setDrawColor(34, 197, 94);
            doc.setLineWidth(1.5);
            doc.circle(W - 50, 140, 16);
            doc.circle(W - 50, 140, 13);
            doc.setFont("helvetica", "bold");
            doc.setFontSize(7);
            doc.setTextColor(34, 197, 94);
            doc.text("VERIFIED", W - 50, 138, { align: "center" });
            doc.text("ECOCLEAN", W - 50, 143, { align: "center" });

            // ─── Bottom accent ───
            doc.setFillColor(34, 197, 94);
            doc.rect(W / 2 - 40, H - 35, 80, 1.5, "F");

            // ─── Footer ───
            doc.setFont("helvetica", "normal");
            doc.setFontSize(8);
            doc.setTextColor(156, 163, 175);
            doc.text(
                `Issued on ${format(new Date(), "MMMM d, yyyy")} • EcoClean Environmental Platform`,
                W / 2,
                H - 25,
                { align: "center" }
            );

            // ─── Download ───
            const filename = `EcoClean_Certificate_${event.title.replace(/\s+/g, "_")}.pdf`;
            doc.save(filename);

            // Mark as generated locally
            setGenerated((prev) => new Set(prev).add(event.id));

            // Save to server
            try {
                await fetch(`/api/events/${event.id}/certificate`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ certificateUrl: filename }),
                });
            } catch {
                // Non-critical — PDF was already downloaded
            }
        } catch (error) {
            console.error("Certificate generation error:", error);
        } finally {
            setGenerating(null);
        }
    }

    return (
        <div className="grid gap-4">
            {events.map((event) => {
                const isGenerated = generated.has(event.id) || event.certificateIssued;
                const isGenerating = generating === event.id;

                return (
                    <div
                        key={event.id}
                        className="bg-white rounded-xl border border-gray-200 p-5 flex items-center gap-4 hover:shadow-md transition-all"
                    >
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-400 to-amber-500 flex items-center justify-center text-white flex-shrink-0">
                            <Award size={24} />
                        </div>
                        <div className="flex-1 min-w-0">
                            <h3 className="font-bold text-gray-900 truncate">{event.title}</h3>
                            <div className="flex items-center gap-3 text-xs text-gray-500 mt-1">
                                <span className="flex items-center gap-1">
                                    <Calendar size={12} />
                                    {format(new Date(event.date), "MMM d, yyyy")}
                                </span>
                                <span className="flex items-center gap-1">
                                    <MapPin size={12} />
                                    {event.location}
                                </span>
                                <span className="text-gray-400">
                                    by {event.organizerName}
                                </span>
                                <span className="font-medium text-indigo-600">
                                    +{event.pointsEarned} pts
                                </span>
                                {event.wasteKg > 0 && (
                                    <span className="font-medium text-green-600">
                                        {event.wasteKg.toFixed(1)} kg collected
                                    </span>
                                )}
                            </div>
                        </div>
                        <button
                            onClick={() => generateCertificate(event)}
                            disabled={isGenerating}
                            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium transition-all ${isGenerated
                                    ? "bg-green-50 text-green-700 border border-green-200"
                                    : "bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg shadow-indigo-200"
                                } disabled:opacity-50`}
                        >
                            {isGenerating ? (
                                <>
                                    <Loader2 size={16} className="animate-spin" />
                                    Generating…
                                </>
                            ) : isGenerated ? (
                                <>
                                    <CheckCircle2 size={16} />
                                    Download Again
                                </>
                            ) : (
                                <>
                                    <Download size={16} />
                                    Download Certificate
                                </>
                            )}
                        </button>
                    </div>
                );
            })}
        </div>
    );
}
