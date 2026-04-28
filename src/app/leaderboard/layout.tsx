import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "Leaderboard",
    description: "See the top environmental champions. Compete on the EcoClean leaderboard and earn badges.",
    openGraph: {
        title: "Leaderboard | EcoClean",
        description: "Top environmental champions ranked by impact.",
    },
};

export default function LeaderboardLayout({ children }: { children: React.ReactNode }) {
    return <>{children}</>;
}
