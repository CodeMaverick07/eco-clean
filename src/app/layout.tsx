import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { SessionProvider } from "next-auth/react";
import ChatBotWrapper from "@/components/chat/ChatBotWrapper";
import { Toaster } from "react-hot-toast";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
    title: {
        default: "EcoClean — Clean Earth Starts With You",
        template: "%s | EcoClean",
    },
    description:
        "Join community-driven cleanup drives, track your environmental impact with AI-powered waste detection, and earn recognition for making the world a better place.",
    keywords: ["cleanup", "environment", "waste management", "volunteering", "sustainability", "eco"],
    openGraph: {
        title: "EcoClean — Clean Earth Starts With You",
        description: "AI-powered community cleanup platform",
        siteName: "EcoClean",
        type: "website",
    },
    metadataBase: new URL(process.env.NEXTAUTH_URL || "http://localhost:3000"),
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en">
            <body className={inter.className}>
                <SessionProvider>
                    <Navbar />
                    <main className="min-h-screen">{children}</main>
                    <Footer />
                    <ChatBotWrapper />
                    <Toaster
                        position="bottom-right"
                        toastOptions={{
                            duration: 4000,
                            style: {
                                borderRadius: "12px",
                                padding: "12px 16px",
                                fontSize: "14px",
                            },
                            success: {
                                iconTheme: { primary: "#16a34a", secondary: "#fff" },
                            },
                            error: {
                                iconTheme: { primary: "#dc2626", secondary: "#fff" },
                            },
                        }}
                    />
                </SessionProvider>
            </body>
        </html>
    );
}
