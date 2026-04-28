"use client";

import { useEffect } from "react";
import { AlertTriangle, RotateCcw, ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function DashboardError({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    useEffect(() => {
        console.error("[Dashboard Error]", error);
    }, [error]);

    return (
        <div className="flex-1 flex items-center justify-center p-8">
            <div className="text-center max-w-sm">
                <div className="mx-auto mb-4 h-14 w-14 rounded-2xl bg-amber-50 flex items-center justify-center">
                    <AlertTriangle size={28} className="text-amber-500" />
                </div>
                <h2 className="text-lg font-bold text-gray-900 mb-1">Dashboard Error</h2>
                <p className="text-sm text-gray-500 mb-5">
                    {error.message || "Something went wrong loading this section."}
                </p>
                <div className="flex items-center justify-center gap-3">
                    <button
                        onClick={reset}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition-colors"
                    >
                        <RotateCcw size={14} /> Retry
                    </button>
                    <Link
                        href="/dashboard"
                        className="inline-flex items-center gap-2 px-4 py-2 border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors"
                    >
                        <ArrowLeft size={14} /> Dashboard
                    </Link>
                </div>
            </div>
        </div>
    );
}
