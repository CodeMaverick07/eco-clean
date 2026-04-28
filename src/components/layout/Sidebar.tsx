"use client";

import Link from "next/link";
import {
    LayoutDashboard,
    CalendarDays,
    CalendarSearch,
    Upload,
    Trophy,
    GraduationCap,
    Award,
    MessageCircle,
    Settings,
    Sparkles,
    User,
    Menu,
    X,
    LucideIcon,
    Shield,
    FileText,
} from "lucide-react";
import { useState } from "react";

/* ── Link definition with optional role guard ── */
interface NavLink {
    href: string;
    icon: LucideIcon;
    label: string;
}

interface NavSection {
    title?: string;
    links: NavLink[];
    /** Only show this section for these roles */
    roles?: string[];
}

const sections: NavSection[] = [
    {
        links: [
            { href: "/dashboard", icon: LayoutDashboard, label: "Overview" },
        ],
    },
    {
        title: "Events",
        links: [
            { href: "/events", icon: CalendarSearch, label: "Browse Events" },
            { href: "/dashboard/events", icon: CalendarDays, label: "My Events" },
        ],
        roles: ["VOLUNTEER", "ADMIN"],
    },
    {
        title: "Events",
        links: [
            { href: "/events", icon: CalendarSearch, label: "Browse Events" },
        ],
        roles: ["ORGANIZER"],
    },
    {
        title: "Activity",
        roles: ["VOLUNTEER", "ADMIN"],
        links: [
            { href: "/dashboard/waste-report", icon: Upload, label: "Waste Report" },
            { href: "/leaderboard", icon: Trophy, label: "Leaderboard" },
            { href: "/training", icon: GraduationCap, label: "Training" },
            { href: "/dashboard/certificates", icon: Award, label: "Certificates" },
            { href: "/dashboard/impact-stats", icon: Trophy, label: "📊 Impact Stats" },
        ],
    },
    {
        title: "Activity",
        roles: ["ORGANIZER"],
        links: [{ href: "/dashboard/impact-stats", icon: Trophy, label: "📊 Impact Stats" }],
    },
    {
        title: "Organizer",
        roles: ["ORGANIZER", "ADMIN"],
        links: [
            { href: "/dashboard/organizer", icon: Settings, label: "Manage Events" },
            { href: "/dashboard/organizer/content", icon: Sparkles, label: "AI Content" },
            { href: "/dashboard/organizer/reports", icon: FileText, label: "Reports" },
            { href: "/dashboard/organizer/impact", icon: Trophy, label: "Impact Hub" },
        ],
    },
    {
        title: "Admin",
        roles: ["ADMIN"],
        links: [{ href: "/admin", icon: Shield, label: "Admin Dashboard" }],
    },
    {
        title: "Help",
        links: [
            { href: "/dashboard/support", icon: MessageCircle, label: "Support" },
        ],
    },
];

/* ── Props ── */
interface SidebarProps {
    currentPath: string;
    userRole: string;
    userName?: string | null;
    userImage?: string | null;
    userEmail?: string | null;
}

export default function Sidebar({
    currentPath,
    userRole,
    userName,
    userImage,
    userEmail,
}: SidebarProps) {
    const [mobileOpen, setMobileOpen] = useState(false);
    const [unreadReports, setUnreadReports] = useState<number>(0);

    // Lightweight unread badge fetch (organizers only)
    // Avoids changing existing layout/data flow.
    if (typeof window !== "undefined") {
        const role = userRole;
        if ((role === "ORGANIZER" || role === "ADMIN") && (window as any).__ecocleanUnreadReportsFetched !== true) {
            (window as any).__ecocleanUnreadReportsFetched = true;
            fetch("/api/organizer/reports/unread-count")
                .then((r) => r.json())
                .then((d) => setUnreadReports(typeof d.unread === "number" ? d.unread : 0))
                .catch(() => setUnreadReports(0));
        }
    }

    const visibleSections = sections.filter(
        (s) => !s.roles || s.roles.includes(userRole)
    );

    /* ── Shared nav content ── */
    const navContent = (
        <>
            {/* User card */}
            <div className="px-4 py-5 border-b border-gray-100/80">
                <div className="flex items-center gap-3">
                    {userImage ? (
                        <img
                            src={userImage}
                            alt={userName || ""}
                            className="h-9 w-9 rounded-full object-cover ring-2 ring-green-100"
                        />
                    ) : (
                        <div className="h-9 w-9 rounded-full bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center text-white text-sm font-semibold">
                            {userName?.[0]?.toUpperCase() || "?"}
                        </div>
                    )}
                    <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-gray-900 truncate">
                            {userName}
                        </p>
                        <p className="text-[11px] text-gray-400 truncate">
                            {userRole?.charAt(0) + userRole?.slice(1).toLowerCase()}
                        </p>
                    </div>
                    {/* Close (mobile) */}
                    <button
                        onClick={() => setMobileOpen(false)}
                        className="ml-auto lg:hidden p-1 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100"
                    >
                        <X size={16} />
                    </button>
                </div>
            </div>

            {/* Navigation */}
            <nav className="flex-1 overflow-y-auto py-3 px-3 space-y-4">
                {visibleSections.map((section, idx) => (
                    <div key={idx}>
                        {section.title && (
                            <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                                {section.title}
                            </p>
                        )}
                        <div className="space-y-0.5">
                            {section.links.map((link) => {
                                const isActive =
                                    currentPath === link.href ||
                                    (link.href !== "/dashboard" &&
                                        currentPath.startsWith(link.href));
                                const Icon = link.icon;

                                return (
                                    <Link
                                        key={link.href}
                                        href={link.href}
                                        onClick={() => setMobileOpen(false)}
                                        className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-all ${isActive
                                            ? "bg-green-50 text-green-700"
                                            : "text-gray-500 hover:bg-gray-50 hover:text-gray-800"
                                            }`}
                                    >
                                        <Icon
                                            size={16}
                                            strokeWidth={isActive ? 2.2 : 1.8}
                                            className={
                                                isActive
                                                    ? "text-green-600"
                                                    : "text-gray-400"
                                            }
                                        />
                                        <span className="flex-1">{link.label}</span>
                                        {link.href === "/dashboard/organizer/reports" && unreadReports > 0 && (
                                            <span className="ml-auto text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-600 text-white">
                                                {unreadReports}
                                            </span>
                                        )}
                                    </Link>
                                );
                            })}
                        </div>
                    </div>
                ))}
            </nav>

            {/* Profile link */}
            <div className="p-3 border-t border-gray-100/80">
                <Link
                    href="/profile"
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-all ${currentPath === "/profile" || currentPath === "/dashboard/profile"
                        ? "bg-green-50 text-green-700"
                        : "text-gray-500 hover:bg-gray-50 hover:text-gray-800"
                        }`}
                >
                    <User
                        size={16}
                        strokeWidth={1.8}
                        className="text-gray-400"
                    />
                    <span>Profile</span>
                </Link>
            </div>
        </>
    );

    return (
        <>
            {/* Mobile toggle */}
            <button
                onClick={() => setMobileOpen(true)}
                className="lg:hidden fixed bottom-4 right-4 z-40 bg-green-600 text-white p-3 rounded-full shadow-lg hover:bg-green-700 transition-colors"
                aria-label="Open menu"
            >
                <Menu size={20} />
            </button>

            {/* Mobile overlay */}
            {mobileOpen && (
                <div
                    className="lg:hidden fixed inset-0 z-40 bg-black/30 backdrop-blur-sm"
                    onClick={() => setMobileOpen(false)}
                />
            )}

            {/* Mobile drawer */}
            <aside
                className={`lg:hidden fixed inset-y-0 left-0 z-50 w-64 bg-white flex flex-col shadow-xl transform transition-transform duration-300 ${mobileOpen ? "translate-x-0" : "-translate-x-full"
                    }`}
            >
                {navContent}
            </aside>

            {/* Desktop sidebar */}
            <aside className="hidden lg:flex w-60 bg-white border-r border-gray-100 flex-col min-h-[calc(100vh-64px)] sticky top-16">
                {navContent}
            </aside>
        </>
    );
}
