import Link from "next/link";
import { auth, signOut } from "@/lib/auth";
import {
    Globe,
    LogOut,
    LayoutDashboard,
    CalendarDays,
    Trophy,
    User,
    Award,
    ChevronDown,
    Menu,
    X,
} from "lucide-react";

export default async function Navbar() {
    const session = await auth();
    const user = session?.user;

    return (
        <header className="sticky top-0 z-50 w-full border-b border-green-100 bg-white/90 backdrop-blur-md">
            <div className="container mx-auto flex h-16 items-center justify-between px-4 lg:px-8">
                {/* Logo */}
                <Link
                    href="/"
                    className="flex items-center gap-2 font-bold text-xl text-green-700 hover:text-green-800 transition-colors"
                >
                    <span className="text-2xl">🌍</span>
                    <span className="tracking-tight">EcoClean</span>
                </Link>

                {/* Desktop Nav */}
                <nav className="hidden md:flex items-center gap-1">
                    {user ? (
                        <>
                            <NavLink href="/dashboard" icon={<LayoutDashboard size={16} />} label="Dashboard" />
                            <NavLink href="/events" icon={<CalendarDays size={16} />} label="Events" />
                            <NavLink href="/leaderboard" icon={<Trophy size={16} />} label="Leaderboard" />
                        </>
                    ) : (
                        <>
                            <NavLink href="/#how-it-works" label="How It Works" />
                            <NavLink href="/#features" label="Features" />
                            <NavLink href="/events" label="Events" />
                        </>
                    )}
                </nav>

                {/* Auth Actions */}
                <div className="flex items-center gap-3">
                    {user ? (
                        <div className="relative group">
                            <button className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-green-50 transition-colors">
                                {user.image ? (
                                    <img
                                        src={user.image}
                                        alt={user.name || ""}
                                        className="h-8 w-8 rounded-full border-2 border-green-200"
                                    />
                                ) : (
                                    <div className="h-8 w-8 rounded-full bg-green-100 flex items-center justify-center text-green-700">
                                        <User size={16} />
                                    </div>
                                )}
                                <span className="hidden sm:inline text-sm font-medium text-gray-700">
                                    {user.name?.split(" ")[0]}
                                </span>
                                <ChevronDown size={14} className="text-gray-400" />
                            </button>

                            {/* Dropdown */}
                            <div className="absolute right-0 top-full mt-1 w-56 bg-white rounded-xl shadow-lg border border-gray-100 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
                                <div className="p-3 border-b border-gray-100">
                                    <p className="text-sm font-semibold text-gray-800 truncate">{user.name}</p>
                                    <p className="text-xs text-gray-500 truncate">{user.email}</p>
                                </div>
                                <div className="py-1">
                                    <DropdownLink href="/profile" icon={<User size={16} />} label="My Profile" />
                                    <DropdownLink href="/certificates" icon={<Award size={16} />} label="My Certificates" />
                                </div>
                                <div className="border-t border-gray-100 py-1">
                                    <form
                                        action={async () => {
                                            "use server";
                                            await signOut({ redirectTo: "/" });
                                        }}
                                    >
                                        <button
                                            type="submit"
                                            className="flex w-full items-center gap-3 px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                                        >
                                            <LogOut size={16} />
                                            Sign Out
                                        </button>
                                    </form>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="flex items-center gap-2">
                            <Link
                                href="/login"
                                className="text-sm font-medium text-green-700 border border-green-300 px-4 py-2 rounded-lg hover:bg-green-50 transition-colors"
                            >
                                Log In
                            </Link>
                            <Link
                                href="/register"
                                className="text-sm font-medium bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors shadow-sm"
                            >
                                Sign Up
                            </Link>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}

function NavLink({
    href,
    icon,
    label,
}: {
    href: string;
    icon?: React.ReactNode;
    label: string;
}) {
    return (
        <Link
            href={href}
            className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-gray-600 hover:text-green-700 hover:bg-green-50 rounded-lg transition-colors"
        >
            {icon}
            {label}
        </Link>
    );
}

function DropdownLink({
    href,
    icon,
    label,
}: {
    href: string;
    icon: React.ReactNode;
    label: string;
}) {
    return (
        <Link
            href={href}
            className="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
        >
            {icon}
            {label}
        </Link>
    );
}
