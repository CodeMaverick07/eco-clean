import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "Browse Cleanup Events",
    description: "Find and join community-driven cleanup events near you. Filter by date, distance, and more.",
    openGraph: {
        title: "Browse Cleanup Events | EcoClean",
        description: "Find and join community-driven cleanup events near you.",
    },
};

export default function EventsLayout({ children }: { children: React.ReactNode }) {
    return <>{children}</>;
}
