"use client";

import { useMemo, useState } from "react";
import { Star, MessageSquare, Loader2, CheckCircle2, AlertTriangle } from "lucide-react";

function Stars({
    value,
    onChange,
    label,
}: {
    value: number;
    onChange: (v: number) => void;
    label: string;
}) {
    return (
        <div className="space-y-2">
            <p className="text-sm font-medium text-gray-800">{label}</p>
            <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((s) => (
                    <button
                        key={s}
                        type="button"
                        onClick={() => onChange(s)}
                        className="p-1"
                        aria-label={`${label}: ${s} star`}
                    >
                        <Star
                            size={18}
                            className={
                                s <= value
                                    ? "text-amber-400 fill-amber-400"
                                    : "text-gray-300"
                            }
                        />
                    </button>
                ))}
            </div>
        </div>
    );
}

export default function PostEventFeedbackPrompt({
    eventId,
    eventTitle,
    organizerName,
    onSubmitted,
}: {
    eventId: string;
    eventTitle: string;
    organizerName: string;
    onSubmitted?: () => void;
}) {
    const [open, setOpen] = useState(false);
    const [eventRating, setEventRating] = useState(5);
    const [organizerRating, setOrganizerRating] = useState(5);
    const [comment, setComment] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [done, setDone] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const canSubmit = useMemo(() => {
        return (
            eventRating >= 1 &&
            eventRating <= 5 &&
            organizerRating >= 1 &&
            organizerRating <= 5 &&
            !submitting
        );
    }, [eventRating, organizerRating, submitting]);

    async function submit() {
        setSubmitting(true);
        setError(null);
        try {
            const res = await fetch(`/api/events/${eventId}/feedback`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    eventRating,
                    organizerRating,
                    comment,
                }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                setError(data.error || "Failed to submit feedback");
                return;
            }
            setDone(true);
            onSubmitted?.();
            setTimeout(() => setOpen(false), 900);
        } catch {
            setError("Something went wrong. Please try again.");
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <>
            <button
                type="button"
                onClick={() => setOpen(true)}
                className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-lg hover:bg-indigo-100 transition-colors"
            >
                <MessageSquare size={14} />
                Leave Feedback
            </button>

            {open && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full mx-4 p-6 space-y-5">
                        <div>
                            <h3 className="text-lg font-semibold text-gray-900">
                                Event Feedback
                            </h3>
                            <p className="text-sm text-gray-500 mt-1">
                                {eventTitle}
                            </p>
                        </div>

                        {done ? (
                            <div className="flex items-center gap-2 p-3 rounded-xl bg-green-50 border border-green-200 text-green-700 text-sm">
                                <CheckCircle2 size={18} />
                                Thanks! Your feedback was submitted.
                            </div>
                        ) : (
                            <>
                                <div className="grid sm:grid-cols-2 gap-4">
                                    <Stars
                                        value={eventRating}
                                        onChange={setEventRating}
                                        label="Rate the event"
                                    />
                                    <Stars
                                        value={organizerRating}
                                        onChange={setOrganizerRating}
                                        label={`Rate ${organizerName}`}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-gray-800">
                                        Comment (optional)
                                    </label>
                                    <textarea
                                        value={comment}
                                        onChange={(e) => setComment(e.target.value)}
                                        rows={4}
                                        className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                        placeholder="Share anything you’d like the organizer to know…"
                                        maxLength={1000}
                                    />
                                    <p className="text-xs text-gray-400">
                                        {comment.length}/1000
                                    </p>
                                </div>

                                {error && (
                                    <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                                        <AlertTriangle size={18} className="mt-0.5" />
                                        <span>{error}</span>
                                    </div>
                                )}

                                <div className="flex gap-3 pt-1">
                                    <button
                                        type="button"
                                        onClick={() => setOpen(false)}
                                        disabled={submitting}
                                        className="flex-1 px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors disabled:opacity-50"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="button"
                                        onClick={submit}
                                        disabled={!canSubmit}
                                        className="flex-1 px-4 py-2.5 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                                    >
                                        {submitting ? (
                                            <>
                                                <Loader2
                                                    size={16}
                                                    className="animate-spin"
                                                />
                                                Submitting…
                                            </>
                                        ) : (
                                            "Submit"
                                        )}
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}
        </>
    );
}

