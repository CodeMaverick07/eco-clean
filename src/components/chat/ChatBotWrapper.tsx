"use client";

import { useSession } from "next-auth/react";
import dynamic from "next/dynamic";

const ChatBot = dynamic(() => import("./ChatBot"), { ssr: false });

export default function ChatBotWrapper() {
    const { data: session } = useSession();

    if (!session?.user) return null;

    return <ChatBot />;
}
