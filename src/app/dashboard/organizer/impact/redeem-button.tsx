"use client";

import { useState } from "react";

export default function RedeemRewardButton({ rewardKey }: { rewardKey: string }) {
    const [loading, setLoading] = useState(false);
    const [done, setDone] = useState(false);
    const [error, setError] = useState("");

    async function redeem() {
        setLoading(true);
        setError("");
        try {
            const res = await fetch("/api/organizer/rewards/redeem", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ rewardKey }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error || "Failed to redeem");
            setDone(true);
        } catch (e: any) {
            setError(e?.message || "Failed to redeem");
        } finally {
            setLoading(false);
        }
    }

    if (done) {
        return <span className="text-xs px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">PENDING</span>;
    }

    return (
        <div className="flex items-center gap-2">
            <button
                onClick={redeem}
                disabled={loading}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-purple-600 text-white hover:bg-purple-700 disabled:opacity-50"
            >
                {loading ? "Redeeming..." : "Redeem"}
            </button>
            {error ? <span className="text-xs text-red-500">{error}</span> : null}
        </div>
    );
}

