"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, AlertTriangle } from "lucide-react";

interface CompleteEventButtonProps {
    eventId: string;
    eventTitle: string;
}

export default function CompleteEventButton({
    eventId,
    eventTitle,
}: CompleteEventButtonProps) {
    const [loading, setLoading] = useState(false);
    const [completed, setCompleted] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [showConfirm, setShowConfirm] = useState(false);
    const [result, setResult] = useState<string | null>(null);

    const handleComplete = async () => {
        setLoading(true);
        setError(null);

        try {
            const res = await fetch(`/api/events/${eventId}/complete`, {
                method: "POST",
            });

            const data = await res.json();

            if (!res.ok) {
                setError(data.error || "Failed to complete event");
                return;
            }

            setCompleted(true);
            setResult(data.message);
        } catch {
            setError("Something went wrong. Please try again.");
        } finally {
            setLoading(false);
            setShowConfirm(false);
        }
    };

    if (completed) {
        return (
            <div className="flex flex-col items-center gap-1.5">
                <span className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-green-700 bg-green-50 border border-green-200 rounded-lg">
                    <CheckCircle2 size={14} />
                    Completed
                </span>
                {result && (
                    <p className="text-xs text-green-600 text-center max-w-[200px]">
                        {result}
                    </p>
                )}
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex flex-col items-center gap-1.5">
                <span className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg">
                    <AlertTriangle size={12} />
                    {error}
                </span>
                <button
                    onClick={() => {
                        setError(null);
                        setShowConfirm(true);
                    }}
                    className="text-xs text-gray-500 hover:text-gray-700 underline"
                >
                    Try again
                </button>
            </div>
        );
    }

    return (
        <>
            <button
                onClick={() => setShowConfirm(true)}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 shadow-sm"
            >
                {loading ? (
                    <Loader2 size={14} className="animate-spin" />
                ) : (
                    <CheckCircle2 size={14} />
                )}
                {loading ? "Completing…" : "Complete"}
            </button>

            {/* Confirmation Modal */}
            {showConfirm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl shadow-xl max-w-md w-full mx-4 p-6 space-y-4">
                        <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center">
                                <CheckCircle2
                                    size={20}
                                    className="text-green-600"
                                />
                            </div>
                            <div>
                                <h3 className="font-semibold text-gray-900">
                                    Mark Event as Completed?
                                </h3>
                                <p className="text-sm text-gray-500 mt-0.5">
                                    This action cannot be undone.
                                </p>
                            </div>
                        </div>

                        <div className="bg-gray-50 rounded-xl p-4 text-sm text-gray-600 space-y-1.5">
                            <p className="font-medium text-gray-800">
                                &quot;{eventTitle}&quot;
                            </p>
                            <p>This will automatically:</p>
                            <ul className="list-disc list-inside space-y-0.5 text-gray-500">
                                <li>Mark the event status as Completed</li>
                                <li>Award 50 points to each participant</li>
                                <li>Generate certificates for all volunteers</li>
                                <li>Update leaderboard rankings</li>
                            </ul>
                        </div>

                        <div className="flex gap-3 pt-2">
                            <button
                                onClick={() => setShowConfirm(false)}
                                disabled={loading}
                                className="flex-1 px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors disabled:opacity-50"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleComplete}
                                disabled={loading}
                                className="flex-1 px-4 py-2.5 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                {loading ? (
                                    <>
                                        <Loader2
                                            size={14}
                                            className="animate-spin"
                                        />
                                        Processing…
                                    </>
                                ) : (
                                    <>
                                        <CheckCircle2 size={14} />
                                        Yes, Complete Event
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
