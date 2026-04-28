"use client";

import { useTransition } from "react";
import { joinEvent } from "@/app/actions/events";
import { ArrowRight, CheckCircle2, Loader2, LogIn } from "lucide-react";
import Link from "next/link";
import toast from "react-hot-toast";

interface JoinButtonProps {
    eventId: string;
    hasJoined: boolean;
    isLoggedIn: boolean;
    eventStatus: string;
}

export default function JoinButton({
    eventId,
    hasJoined,
    isLoggedIn,
    eventStatus,
}: JoinButtonProps) {
    const [isPending, startTransition] = useTransition();

    const handleJoin = () => {
        startTransition(async () => {
            const result = await joinEvent(eventId);
            if (result?.error) {
                toast.error(result.error);
            } else if (result?.success) {
                toast.success(result.success);
            }
        });
    };

    if (!isLoggedIn) {
        return (
            <Link
                href="/login"
                className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 transition-colors"
            >
                <LogIn size={18} /> Sign in to Join
            </Link>
        );
    }

    if (hasJoined) {
        return (
            <button
                disabled
                className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-green-100 text-green-700 font-medium rounded-lg cursor-not-allowed"
            >
                <CheckCircle2 size={18} /> Already Joined
            </button>
        );
    }

    if (eventStatus === "COMPLETED") {
        return (
            <button
                disabled
                className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-gray-100 text-gray-500 font-medium rounded-lg cursor-not-allowed"
            >
                Event Completed
            </button>
        );
    }

    return (
        <button
            onClick={handleJoin}
            disabled={isPending}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
        >
            {isPending ? (
                <Loader2 size={18} className="animate-spin" />
            ) : (
                <ArrowRight size={18} />
            )}
            {isPending ? "Joining..." : "Join This Event"}
        </button>
    );
}
