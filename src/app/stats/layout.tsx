import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "Environmental Impact",
    description: "Track the real-time environmental impact of EcoClean cleanup drives worldwide.",
    openGraph: {
        title: "Environmental Impact | EcoClean",
        description: "Real-time environmental impact statistics.",
    },
};

export default function StatsLayout({ children }: { children: React.ReactNode }) {
    return <>{children}</>;
}
