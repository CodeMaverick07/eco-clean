import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "Training & Safety",
    description: "Learn waste handling best practices, safety procedures, and environmental awareness through interactive training modules.",
    openGraph: {
        title: "Training & Safety | EcoClean",
        description: "Interactive environmental training modules.",
    },
};

export default function TrainingLayout({ children }: { children: React.ReactNode }) {
    return <>{children}</>;
}
