import { Metadata } from "next";
import SupportChat from "@/components/chat/SupportChat";

export const metadata: Metadata = {
    title: "Support Chat | EcoClean",
    description: "Get help from our AI support assistant.",
};

export default function SupportPage() {
    return (
        <div className="h-[calc(100vh-8rem)] flex flex-col">
            <div className="mb-6">
                <h1 className="text-2xl font-bold text-gray-900">Support Chat</h1>
                <p className="text-gray-500">Ask questions about events, waste reporting, or rewards.</p>
            </div>

            <div className="flex-1 bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm relative">
                <SupportChat />
            </div>
        </div>
    );
}
