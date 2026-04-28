"use client";

import { useState, useRef, useCallback, useEffect, FormEvent } from "react";
import { Upload, Camera, X, Loader2, CheckCircle2, AlertTriangle, Sparkles } from "lucide-react";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import { submitWasteReport } from "@/app/actions/waste";

interface DetectionResult {
    types: string[];
    confidence: Record<string, number>;
    source: string;
    estimatedWeightKg?: number;
}

interface UserEvent {
    id: string;
    title: string;
    date: string;
    status: string;
}

const WASTE_TYPE_COLORS: Record<string, string> = {
    plastic: "bg-blue-100 text-blue-700 border-blue-200",
    glass: "bg-cyan-100 text-cyan-700 border-cyan-200",
    metal: "bg-slate-100 text-slate-700 border-slate-200",
    paper: "bg-amber-100 text-amber-700 border-amber-200",
    organic: "bg-green-100 text-green-700 border-green-200",
    textile: "bg-purple-100 text-purple-700 border-purple-200",
    electronic: "bg-red-100 text-red-700 border-red-200",
    other: "bg-gray-100 text-gray-700 border-gray-200",
};

export default function WasteReportForm() {
    // ── State ──
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [imageBase64, setImageBase64] = useState<string | null>(null);
    const [detecting, setDetecting] = useState(false);
    const [detection, setDetection] = useState<DetectionResult | null>(null);
    const [events, setEvents] = useState<UserEvent[]>([]);
    const [loadingEvents, setLoadingEvents] = useState(true);
    const [selectedEventId, setSelectedEventId] = useState("");
    const [weightKg, setWeightKg] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [result, setResult] = useState<{ success?: string; error?: string } | null>(null);
    const [dragActive, setDragActive] = useState(false);

    const fileInputRef = useRef<HTMLInputElement>(null);

    // ── Fetch user events on mount ──
    useEffect(() => {
        async function fetchEvents() {
            try {
                const res = await fetch("/api/user/events");
                if (res.ok) {
                    const data = await res.json();
                    setEvents(data.events || []);
                }
            } catch {
                console.warn("Failed to fetch events");
            } finally {
                setLoadingEvents(false);
            }
        }
        fetchEvents();
    }, []);

    // ── File → base64 conversion ──
    const processFile = useCallback(async (file: File) => {
        if (!file.type.startsWith("image/")) {
            setResult({ error: "Please upload an image file (JPG, PNG)" });
            return;
        }
        if (file.size > 10 * 1024 * 1024) {
            setResult({ error: "File size must be under 10MB" });
            return;
        }

        setImageFile(file);
        setDetection(null);
        setResult(null);

        // Create preview URL
        const previewUrl = URL.createObjectURL(file);
        setImagePreview(previewUrl);

        // Convert to base64
        const reader = new FileReader();
        reader.onload = () => {
            const base64 = reader.result as string;
            setImageBase64(base64);
            // Auto-trigger detection
            runDetection(base64);
        };
        reader.readAsDataURL(file);
    }, []);

    // ── Drag-and-drop handlers ──
    const handleDrag = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === "dragenter" || e.type === "dragover") {
            setDragActive(true);
        } else if (e.type === "dragleave") {
            setDragActive(false);
        }
    }, []);

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);
        const file = e.dataTransfer.files?.[0];
        if (file) processFile(file);
    }, [processFile]);

    const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) processFile(file);
    }, [processFile]);

    // ── AI detection ──
    const runDetection = async (base64: string) => {
        setDetecting(true);
        try {
            const res = await fetch("/api/waste/detect", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ image: base64 }),
            });
            if (res.ok) {
                const data: DetectionResult = await res.json();
                setDetection(data);
                if (data.estimatedWeightKg) {
                    setWeightKg(data.estimatedWeightKg.toString());
                }
            } else {
                console.warn("Detection API returned error:", res.status);
            }
        } catch (err) {
            console.warn("Detection request failed:", err);
        } finally {
            setDetecting(false);
        }
    };

    // ── Remove image ──
    const clearImage = () => {
        setImageFile(null);
        setImagePreview(null);
        setImageBase64(null);
        setDetection(null);
        setResult(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
    };

    // ── Submit form ──
    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();

        if (!imageBase64 || !selectedEventId || !weightKg) {
            setResult({ error: "Please fill in all fields" });
            return;
        }

        setSubmitting(true);
        setResult(null);

        try {
            const formData = new FormData();
            formData.append("eventId", selectedEventId);
            formData.append("imageUrl", imagePreview || "");
            formData.append("imageBase64", imageBase64);
            formData.append("weightKg", weightKg);
            formData.append(
                "detectedTypes",
                JSON.stringify(detection?.types || [])
            );

            const res = await submitWasteReport(formData);
            if (res.error) {
                setResult({ error: res.error });
            } else {
                setResult({ success: res.success || "Report submitted!" });
                // Reset form after success
                setTimeout(() => {
                    clearImage();
                    setSelectedEventId("");
                    setWeightKg("");
                    setResult(null);
                }, 3000);
            }
        } catch {
            setResult({ error: "Something went wrong" });
        } finally {
            setSubmitting(false);
        }
    };

    const isFormValid = imageBase64 && selectedEventId && weightKg && parseFloat(weightKg) > 0;

    return (
        <form onSubmit={handleSubmit} className="space-y-6 max-w-2xl mx-auto">
            {/* ── Image Upload Zone ── */}
            <Card>
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                    Waste Photo
                </label>

                {!imagePreview ? (
                    <div
                        onDragEnter={handleDrag}
                        onDragLeave={handleDrag}
                        onDragOver={handleDrag}
                        onDrop={handleDrop}
                        onClick={() => fileInputRef.current?.click()}
                        className={`relative p-10 border-2 border-dashed rounded-xl transition-all cursor-pointer
                            ${dragActive
                                ? "border-green-500 bg-green-50"
                                : "border-gray-300 bg-gray-50 hover:bg-gray-100 hover:border-green-400"
                            }`}
                    >
                        <div className="flex flex-col items-center gap-3 text-center">
                            <div className={`h-14 w-14 rounded-full flex items-center justify-center transition-colors ${dragActive ? "bg-green-200 text-green-700" : "bg-green-100 text-green-600"
                                }`}>
                                <Upload size={28} />
                            </div>
                            <div>
                                <p className="text-sm font-medium text-gray-700">
                                    Drop your waste photo here, or{" "}
                                    <span className="text-green-600 underline">browse</span>
                                </p>
                                <p className="text-xs text-gray-400 mt-1">
                                    JPG, PNG up to 10MB
                                </p>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="relative">
                        <img
                            src={imagePreview}
                            alt="Uploaded waste"
                            className="w-full h-64 object-cover rounded-xl"
                        />
                        <button
                            type="button"
                            onClick={clearImage}
                            className="absolute top-3 right-3 h-8 w-8 bg-black/60 hover:bg-black/80 text-white rounded-full flex items-center justify-center transition-colors"
                        >
                            <X size={16} />
                        </button>
                        {imageFile && (
                            <div className="absolute bottom-3 left-3 bg-black/60 text-white text-xs px-3 py-1.5 rounded-full flex items-center gap-1.5">
                                <Camera size={12} />
                                {imageFile.name}
                            </div>
                        )}
                    </div>
                )}

                <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    className="hidden"
                />
            </Card>

            {/* ── AI Detection Results ── */}
            {(detecting || detection) && (
                <Card>
                    <div className="flex items-center gap-2 mb-3">
                        <Sparkles size={18} className="text-green-600" />
                        <span className="text-sm font-semibold text-gray-700">
                            AI Waste Detection
                        </span>
                        {detection && (
                            <span className="ml-auto text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
                                via {detection.source}
                            </span>
                        )}
                    </div>

                    {detecting ? (
                        <div className="flex items-center gap-3 py-4 text-gray-500">
                            <Loader2 size={20} className="animate-spin text-green-600" />
                            <span className="text-sm">Analyzing your image…</span>
                        </div>
                    ) : detection ? (
                        <div className="space-y-3">
                            <p className="text-xs text-gray-500">Detected waste types:</p>
                            <div className="flex flex-wrap gap-2">
                                {detection.types.map((type) => (
                                    <span
                                        key={type}
                                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border ${WASTE_TYPE_COLORS[type] || WASTE_TYPE_COLORS.other
                                            }`}
                                    >
                                        {type}
                                        <span className="opacity-60">
                                            {Math.round((detection.confidence[type] || 0) * 100)}%
                                        </span>
                                    </span>
                                ))}
                            </div>
                            {detection.estimatedWeightKg && (
                                <div className="flex items-center gap-2 mt-2 pt-2 border-t border-gray-100">
                                    <span className="text-sm font-medium text-gray-700">Estimated Weight:</span>
                                    <span className="text-sm font-bold text-green-600">{detection.estimatedWeightKg} kg</span>
                                </div>
                            )}
                        </div>
                    ) : null}
                </Card>
            )}

            {/* ── Event Selection & Weight ── */}
            <Card>
                <div className="space-y-5">
                    {/* Event dropdown */}
                    <div>
                        <label
                            htmlFor="event-select"
                            className="block text-sm font-semibold text-gray-700 mb-1.5"
                        >
                            Cleanup Event
                        </label>
                        {loadingEvents ? (
                            <div className="flex items-center gap-2 text-sm text-gray-400 py-2">
                                <Loader2 size={14} className="animate-spin" />
                                Loading events…
                            </div>
                        ) : events.length === 0 ? (
                            <p className="text-sm text-gray-400 py-2">
                                No events found. Join an event first to submit a waste report.
                            </p>
                        ) : (
                            <select
                                id="event-select"
                                value={selectedEventId}
                                onChange={(e) => setSelectedEventId(e.target.value)}
                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors"
                            >
                                <option value="">Select an event…</option>
                                {events.map((event) => (
                                    <option key={event.id} value={event.id}>
                                        {event.title} — {new Date(event.date).toLocaleDateString()}
                                    </option>
                                ))}
                            </select>
                        )}
                    </div>

                    {/* Weight input */}
                    <div>
                        <label
                            htmlFor="weight-input"
                            className="block text-sm font-semibold text-gray-700 mb-1.5"
                        >
                            Weight Collected (kg)
                        </label>
                        <input
                            id="weight-input"
                            type="number"
                            step="0.1"
                            min="0.1"
                            placeholder="e.g. 5.2"
                            value={weightKg}
                            onChange={(e) => setWeightKg(e.target.value)}
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors"
                        />
                    </div>
                </div>
            </Card>

            {/* ── Feedback Messages ── */}
            {result && (
                <div
                    className={`flex items-start gap-3 p-4 rounded-xl text-sm ${result.success
                        ? "bg-green-50 text-green-700 border border-green-200"
                        : "bg-red-50 text-red-700 border border-red-200"
                        }`}
                >
                    {result.success ? (
                        <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
                    ) : (
                        <AlertTriangle size={18} className="mt-0.5 shrink-0" />
                    )}
                    <span>{result.success || result.error}</span>
                </div>
            )}

            {/* ── Submit Button ── */}
            <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={!isFormValid || submitting}
                loading={submitting}
            >
                {submitting ? "Submitting Report…" : "Submit Waste Report"}
            </Button>
        </form>
    );
}
