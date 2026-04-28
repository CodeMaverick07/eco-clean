"use client";

import { useMemo, useRef, useState } from "react";
import html2canvas from "html2canvas";
import { Download, Image as ImageIcon, Loader2, X } from "lucide-react";
import { format } from "date-fns";

export default function PosterGeneratorButton({
    event,
}: {
    event: {
        id: string;
        title: string;
        date: string;
        location: string;
        organizerName: string;
        coverImage?: string | null;
    };
}) {
    const [open, setOpen] = useState(false);
    const [busy, setBusy] = useState(false);
    const posterRef = useRef<HTMLDivElement>(null);

    const dateText = useMemo(() => {
        try {
            return format(new Date(event.date), "EEE, MMM d · h:mm a");
        } catch {
            return event.date;
        }
    }, [event.date]);

    async function download(kind: "png" | "jpeg") {
        if (!posterRef.current) return;
        setBusy(true);
        try {
            const canvas = await html2canvas(posterRef.current, {
                scale: 2,
                backgroundColor: "#ffffff",
                useCORS: true,
            });
            const mime = kind === "png" ? "image/png" : "image/jpeg";
            const dataUrl = canvas.toDataURL(mime, 0.92);
            const a = document.createElement("a");
            a.href = dataUrl;
            a.download = `EcoClean_Poster_${event.title.replace(/\\s+/g, "_")}.${kind}`;
            a.click();
        } finally {
            setBusy(false);
        }
    }

    async function share() {
        if (!posterRef.current) return;
        if (!(navigator as any).share) return;
        setBusy(true);
        try {
            const canvas = await html2canvas(posterRef.current, {
                scale: 2,
                backgroundColor: "#ffffff",
                useCORS: true,
            });
            const blob: Blob | null = await new Promise((resolve) =>
                canvas.toBlob(resolve, "image/png")
            );
            if (!blob) return;
            const file = new File([blob], "EcoCleanPoster.png", { type: "image/png" });
            await (navigator as any).share({
                title: event.title,
                text: `Join me for "${event.title}"`,
                files: [file],
            });
        } finally {
            setBusy(false);
        }
    }

    return (
        <>
            <button
                type="button"
                onClick={() => setOpen(true)}
                className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-lg hover:bg-indigo-100 transition-colors"
            >
                <ImageIcon size={14} />
                Generate Poster
            </button>

            {open && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl shadow-xl max-w-3xl w-full mx-4 p-6 space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="text-lg font-semibold text-gray-900">
                                Event Poster
                            </h3>
                            <button
                                type="button"
                                onClick={() => setOpen(false)}
                                className="p-2 rounded-lg hover:bg-gray-100"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {/* Poster */}
                        <div className="flex justify-center">
                            <div
                                ref={posterRef}
                                className="w-[900px] max-w-full aspect-[16/9] rounded-2xl overflow-hidden border border-gray-200 shadow-sm relative"
                                style={{
                                    background:
                                        "linear-gradient(135deg, #ecfdf5 0%, #d1fae5 35%, #eff6ff 100%)",
                                }}
                            >
                                {event.coverImage ? (
                                    <img
                                        src={event.coverImage}
                                        alt=""
                                        className="absolute inset-0 w-full h-full object-cover opacity-25"
                                    />
                                ) : null}
                                <div className="absolute inset-0 bg-gradient-to-tr from-white/80 via-white/50 to-transparent" />

                                <div className="relative h-full p-10 flex flex-col justify-between">
                                    <div className="flex items-center justify-between">
                                        <div className="text-sm font-extrabold text-emerald-700 tracking-wider">
                                            ECOCLEAN
                                        </div>
                                        <div className="text-xs font-medium text-gray-600">
                                            {event.location}
                                        </div>
                                    </div>

                                    <div>
                                        <h1 className="text-4xl md:text-5xl font-extrabold text-gray-900 leading-tight">
                                            {event.title}
                                        </h1>
                                        <p className="text-gray-600 mt-3 text-lg">
                                            {dateText}
                                        </p>
                                        <p className="text-gray-500 mt-2 text-sm">
                                            Organized by {event.organizerName}
                                        </p>
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <div className="text-xs text-gray-500">
                                            View details: /events/{event.id}
                                        </div>
                                        <div className="px-3 py-1.5 rounded-full bg-emerald-600 text-white text-xs font-semibold">
                                            Join • Clean • Earn Points
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="flex flex-wrap gap-2 justify-end pt-2">
                            <button
                                type="button"
                                disabled={busy}
                                onClick={() => download("png")}
                                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
                            >
                                {busy ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                                Download PNG
                            </button>
                            <button
                                type="button"
                                disabled={busy}
                                onClick={() => download("jpeg")}
                                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-gray-900 text-white hover:bg-black disabled:opacity-50"
                            >
                                {busy ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                                Download JPEG
                            </button>
                            {"share" in navigator && (
                                <button
                                    type="button"
                                    disabled={busy}
                                    onClick={share}
                                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
                                >
                                    Share
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

