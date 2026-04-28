"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

export default function ClaimCertificatePanel() {
    const [open, setOpen] = useState(false);
    const [file, setFile] = useState<File | null>(null);
    const [loading, setLoading] = useState(false);
    const router = useRouter();

    async function submit() {
        if (!file) {
            toast.error("Please choose a PDF certificate file.");
            return;
        }
        setLoading(true);
        try {
            const fd = new FormData();
            fd.set("file", file);
            const res = await fetch("/api/certificates/claim", {
                method: "POST",
                body: fd,
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Failed to claim certificate points");
            toast.success(`🎉 ${data.pointsAwarded} points awarded!`);
            setFile(null);
            router.refresh();
        } catch (error: any) {
            toast.error(error?.message || "Failed to claim points");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="mt-4 rounded-lg border border-gray-200">
            <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                className="w-full text-left px-3 py-2 text-xs font-semibold text-gray-700 bg-gray-50 hover:bg-gray-100 rounded-t-lg"
            >
                🏅 Claim Certificate Points
            </button>
            {open && (
                <div className="p-3 space-y-3">
                    <input
                        type="file"
                        accept=".pdf"
                        onChange={(e) => setFile(e.target.files?.[0] || null)}
                        className="block w-full text-xs text-gray-600 file:mr-3 file:rounded-md file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:text-indigo-700"
                    />
                    <button
                        type="button"
                        onClick={submit}
                        disabled={!file || loading}
                        className="px-3 py-2 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700 disabled:opacity-60"
                    >
                        {loading ? "Submitting..." : "Submit Certificate"}
                    </button>
                </div>
            )}
        </div>
    );
}

