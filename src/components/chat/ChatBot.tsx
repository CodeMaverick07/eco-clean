"use client";

import { useChat } from "ai/react";
import { useState, useRef, useEffect } from "react";
import { MessageCircle, X, Send, Bot, User, Sparkles } from "lucide-react";

const QUICK_REPLIES = [
    "How to segregate waste?",
    "Safety tips",
    "How do points work?",
    "How to join an event?",
    "What events are near me?",
    "Report an issue",
];

export default function ChatBot() {
    const [open, setOpen] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);
    const [userLat, setUserLat] = useState<number | null>(null);
    const [userLng, setUserLng] = useState<number | null>(null);

    const { messages, input, handleInputChange, handleSubmit, isLoading, append } =
        useChat({
            api: "/api/chat",
            body: { userLat, userLng },
        });

    // Auto-scroll on new messages
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages, isLoading]);

    const handleQuickReply = (text: string) => {
        append({ role: "user", content: text });
    };

    const shareLocation = () => {
        if (!navigator.geolocation) {
            append({ role: "user", content: "What events are near me? (No GPS available.)" });
            return;
        }
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                setUserLat(pos.coords.latitude);
                setUserLng(pos.coords.longitude);
                append({ role: "user", content: "What events are near me?" });
            },
            () => {
                append({
                    role: "user",
                    content: "What events are near me? (I couldn't share location.)",
                });
            },
            { enableHighAccuracy: true }
        );
    };

    return (
        <>
            {/* Floating Button */}
            <button
                onClick={() => setOpen(!open)}
                className={`fixed bottom-6 right-6 z-50 p-4 rounded-full shadow-lg transition-all duration-300 ${open
                        ? "bg-gray-700 hover:bg-gray-800 rotate-90"
                        : "bg-gradient-to-br from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 animate-bounce-slow"
                    }`}
                aria-label={open ? "Close chat" : "Open chat"}
            >
                {open ? (
                    <X size={24} className="text-white" />
                ) : (
                    <MessageCircle size={24} className="text-white" />
                )}
            </button>

            {/* Chat Window */}
            {open && (
                <div className="fixed bottom-24 right-6 z-50 w-[380px] max-w-[calc(100vw-3rem)] h-[520px] max-h-[calc(100vh-8rem)] bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-300">
                    {/* Header */}
                    <div className="bg-gradient-to-r from-green-500 to-emerald-600 px-5 py-4 flex items-center gap-3">
                        <div className="bg-white/20 p-2 rounded-xl">
                            <Bot size={20} className="text-white" />
                        </div>
                        <div className="flex-1">
                            <h3 className="text-white font-semibold text-sm">
                                EcoClean Assistant
                            </h3>
                            <p className="text-green-100 text-xs">
                                {isLoading ? "Typing…" : "Online"}
                            </p>
                        </div>
                        <div className="flex gap-1">
                            <span className="w-2 h-2 bg-green-300 rounded-full animate-pulse" />
                        </div>
                    </div>

                    {/* Messages */}
                    <div
                        ref={scrollRef}
                        className="flex-1 overflow-y-auto px-4 py-4 space-y-4 bg-gray-50/50"
                    >
                        {/* Welcome message */}
                        {messages.length === 0 && (
                            <div className="space-y-4">
                                <div className="flex gap-2.5">
                                    <div className="shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center">
                                        <Bot size={16} className="text-white" />
                                    </div>
                                    <div className="bg-white px-4 py-3 rounded-2xl rounded-tl-sm shadow-sm border border-gray-100 text-sm text-gray-700 max-w-[85%]">
                                        Hi there! 🌱 I&apos;m your EcoClean assistant. Ask me
                                        about waste sorting, cleanup tips, safety measures, or how
                                        to use the platform!
                                    </div>
                                </div>

                                {/* Quick Reply Chips */}
                                <div className="flex flex-wrap gap-2 pl-10">
                                    {QUICK_REPLIES.map((text) => (
                                        <button
                                            key={text}
                                            onClick={() => handleQuickReply(text)}
                                            className="inline-flex items-center gap-1 px-3 py-1.5 bg-white border border-green-200 rounded-full text-xs font-medium text-green-700 hover:bg-green-50 hover:border-green-300 transition-colors shadow-sm"
                                        >
                                            <Sparkles size={10} />
                                            {text}
                                        </button>
                                    ))}
                                    <button
                                        onClick={shareLocation}
                                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-white border border-indigo-200 rounded-full text-xs font-medium text-indigo-700 hover:bg-indigo-50 hover:border-indigo-300 transition-colors shadow-sm"
                                    >
                                        <Sparkles size={10} />
                                        Share location
                                    </button>
                                </div>
                            </div>
                        )}

                        {messages.map((msg) => (
                            <div
                                key={msg.id}
                                className={`flex gap-2.5 ${msg.role === "user" ? "justify-end" : ""
                                    }`}
                            >
                                {msg.role === "assistant" && (
                                    <div className="shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center">
                                        <Bot size={16} className="text-white" />
                                    </div>
                                )}
                                <div
                                    className={`px-4 py-3 rounded-2xl text-sm max-w-[85%] ${msg.role === "user"
                                            ? "bg-gradient-to-br from-green-500 to-emerald-600 text-white rounded-tr-sm shadow-sm"
                                            : "bg-white text-gray-700 rounded-tl-sm shadow-sm border border-gray-100"
                                        }`}
                                >
                                    <p className="whitespace-pre-wrap leading-relaxed">
                                        {msg.content}
                                    </p>
                                </div>
                                {msg.role === "user" && (
                                    <div className="shrink-0 w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center">
                                        <User size={16} className="text-gray-600" />
                                    </div>
                                )}
                            </div>
                        ))}

                        {/* Typing indicator */}
                        {isLoading && (
                            <div className="flex gap-2.5">
                                <div className="shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center">
                                    <Bot size={16} className="text-white" />
                                </div>
                                <div className="bg-white px-4 py-3 rounded-2xl rounded-tl-sm shadow-sm border border-gray-100">
                                    <div className="flex gap-1.5">
                                        <span className="w-2 h-2 bg-gray-300 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                                        <span className="w-2 h-2 bg-gray-300 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                                        <span className="w-2 h-2 bg-gray-300 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Input */}
                    <form
                        onSubmit={handleSubmit}
                        className="p-3 border-t border-gray-100 bg-white flex items-center gap-2"
                    >
                        <input
                            value={input}
                            onChange={handleInputChange}
                            placeholder="Ask me anything about EcoClean…"
                            className="flex-1 px-4 py-2.5 bg-gray-50 rounded-xl text-sm border border-gray-200 focus:outline-none focus:ring-2 focus:ring-green-300 focus:border-green-400 placeholder:text-gray-400 transition-all"
                            disabled={isLoading}
                        />
                        <button
                            type="submit"
                            disabled={isLoading || !input.trim()}
                            className="p-2.5 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl text-white hover:from-green-600 hover:to-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm"
                        >
                            <Send size={16} />
                        </button>
                    </form>
                </div>
            )}

            {/* Custom animation */}
            <style jsx global>{`
        @keyframes bounce-slow {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-4px); }
        }
        .animate-bounce-slow {
          animation: bounce-slow 3s ease-in-out infinite;
        }
        @keyframes fade-in {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slide-in-from-bottom-4 {
          from { transform: translateY(1rem); }
          to { transform: translateY(0); }
        }
        .animate-in {
          animation: fade-in 0.3s ease-out, slide-in-from-bottom-4 0.3s ease-out;
        }
      `}</style>
        </>
    );
}
