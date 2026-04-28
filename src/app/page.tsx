import Link from "next/link";
import prisma from "@/lib/prisma";
import {
    ArrowRight,
    Search,
    Users,
    BarChart3,
    MapPin,
    Trophy,
    Shield,
    Bot,
    Award,
    ScanLine,
    Recycle,
    TreePine,
    Leaf,
    Waves,
    BadgeCheck,
} from "lucide-react";

async function getStats() {
    const [totalWaste, totalEvents, totalVolunteers] = await Promise.all([
        prisma.wasteReport.aggregate({ _sum: { weightKg: true } }),
        prisma.event.count(),
        prisma.user.count({ where: { role: "VOLUNTEER" } }),
    ]);

    // Approximate cities from distinct event locations
    const cities = await prisma.event.findMany({
        select: { location: true },
        distinct: ["location"],
    });

    const wasteKg = Math.round(totalWaste._sum.weightKg ?? 0);
    return {
        wasteKg,
        events: totalEvents,
        volunteers: totalVolunteers,
        cities: cities.length,
        co2Saved: Math.round(wasteKg * 2.5),
    };
}

async function getTopOrganizers() {
    const top = await prisma.organizerProfile.findMany({
        where: { isVerified: true },
        orderBy: { trustScore: "desc" },
        take: 3,
        include: {
            user: { select: { id: true, name: true, image: true } },
        },
    });

    return top.map((o) => ({
        id: o.userId,
        name: o.user.name || "Organizer",
        image: o.user.image,
        trustScore: Math.round(o.trustScore),
        averageRating: Math.round(o.averageRating * 10) / 10,
    }));
}

export default async function LandingPage() {
    const stats = await getStats();
    const topOrganizers = await getTopOrganizers();

    return (
        <div className="flex flex-col min-h-screen">
            {/* ─── Hero Section ─── */}
            <section className="relative bg-gradient-to-br from-green-50 via-emerald-50 to-emerald-100 overflow-hidden">
                {/* Decorative blobs */}
                <div className="absolute top-10 left-10 w-72 h-72 bg-green-200/30 rounded-full blur-3xl" />
                <div className="absolute bottom-0 right-0 w-96 h-96 bg-emerald-200/30 rounded-full blur-3xl" />
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-teal-100/20 rounded-full blur-3xl" />

                <div className="relative container mx-auto max-w-6xl px-4 lg:px-8 py-24 md:py-36 text-center">
                    <div className="inline-flex items-center gap-2 bg-green-100 text-green-700 px-4 py-1.5 rounded-full text-sm font-medium mb-8">
                        <Leaf size={16} />
                        Join the movement for a cleaner planet
                    </div>

                    <h1 className="text-5xl md:text-7xl font-extrabold text-gray-900 leading-tight mb-6">
                        Clean Earth Starts
                        <br />
                        <span className="bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
                            With You
                        </span>
                    </h1>

                    <p className="text-lg md:text-xl text-gray-600 max-w-2xl mx-auto mb-10 leading-relaxed">
                        Join community-driven cleanup drives, track your real environmental
                        impact with AI-powered waste detection, and earn recognition for
                        making the world a better place.
                    </p>

                    <div className="flex flex-col sm:flex-row justify-center gap-4">
                        <Link
                            href="/events"
                            className="inline-flex items-center justify-center gap-2 bg-green-600 text-white px-8 py-4 rounded-xl font-bold text-lg hover:bg-green-700 transition-all shadow-lg shadow-green-200 hover:shadow-xl hover:shadow-green-300 hover:-translate-y-0.5"
                        >
                            Join a Cleanup <ArrowRight size={20} />
                        </Link>
                        <Link
                            href="/stats"
                            className="inline-flex items-center justify-center gap-2 bg-white text-green-700 border-2 border-green-200 px-8 py-4 rounded-xl font-bold text-lg hover:bg-green-50 hover:border-green-300 transition-all"
                        >
                            See Our Impact <BarChart3 size={20} />
                        </Link>
                    </div>

                    {/* Floating icons */}
                    <div className="hidden lg:block">
                        <div className="absolute top-28 left-16 bg-white p-3 rounded-2xl shadow-lg animate-bounce" style={{ animationDelay: "0s", animationDuration: "3s" }}>
                            <Recycle size={28} className="text-green-500" />
                        </div>
                        <div className="absolute top-40 right-24 bg-white p-3 rounded-2xl shadow-lg animate-bounce" style={{ animationDelay: "1s", animationDuration: "3.5s" }}>
                            <TreePine size={28} className="text-emerald-500" />
                        </div>
                        <div className="absolute bottom-28 left-28 bg-white p-3 rounded-2xl shadow-lg animate-bounce" style={{ animationDelay: "0.5s", animationDuration: "4s" }}>
                            <Waves size={28} className="text-teal-500" />
                        </div>
                    </div>
                </div>
            </section>

            {/* ─── Stats Bar ─── */}
            <section className="relative -mt-8 z-10 px-4">
                <div className="container mx-auto max-w-5xl">
                    <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-6 md:p-8">
                        <div className="grid grid-cols-2 md:grid-cols-5 gap-6 md:gap-8">
                            <StatCard value={stats.wasteKg} suffix=" kg" label="Waste Collected" icon={<Recycle size={24} className="text-green-500" />} />
                            <StatCard value={stats.events} label="Cleanup Events" icon={<MapPin size={24} className="text-blue-500" />} />
                            <StatCard value={stats.volunteers} label="Volunteers" icon={<Users size={24} className="text-purple-500" />} />
                            <StatCard value={stats.cities} label="Cities Covered" icon={<TreePine size={24} className="text-emerald-500" />} />
                            <StatCard value={stats.co2Saved} suffix=" kg" label="CO₂ Saved" icon={<Leaf size={24} className="text-teal-500" />} />
                        </div>
                        <div className="text-center mt-6 pt-4 border-t border-gray-100">
                            <Link href="/stats" className="text-sm font-medium text-green-600 hover:text-green-700 transition-colors inline-flex items-center gap-1">
                                View Full Impact Report <ArrowRight size={14} />
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            {/* ─── How It Works ─── */}
            <section id="how-it-works" className="py-24 px-4 bg-white">
                <div className="container mx-auto max-w-6xl">
                    <div className="text-center mb-16">
                        <span className="inline-block bg-green-100 text-green-700 px-4 py-1 rounded-full text-sm font-medium mb-4">
                            Simple & Effective
                        </span>
                        <h2 className="text-4xl font-extrabold text-gray-900 mb-4">How It Works</h2>
                        <p className="text-gray-500 max-w-lg mx-auto">
                            Three simple steps to start making a real difference in your community.
                        </p>
                    </div>

                    <div className="grid md:grid-cols-3 gap-8">
                        <StepCard
                            step="01"
                            icon={<Search size={32} className="text-green-600" />}
                            title="Find an Event"
                            description="Browse upcoming cleanup events near you on our interactive map, or create your own if you're an organizer."
                        />
                        <StepCard
                            step="02"
                            icon={<Users size={32} className="text-green-600" />}
                            title="Join & Clean"
                            description="Sign up for an event, show up, and help clean your community. Submit waste reports with photo evidence."
                        />
                        <StepCard
                            step="03"
                            icon={<BarChart3 size={32} className="text-green-600" />}
                            title="Track Impact"
                            description="AI validates your reports, awards points to your profile, and tracks your contribution on the leaderboard."
                        />
                    </div>
                </div>
            </section>

            {/* ─── Features ─── */}
            <section id="features" className="py-24 px-4 bg-gray-50">
                <div className="container mx-auto max-w-6xl">
                    <div className="text-center mb-16">
                        <span className="inline-block bg-emerald-100 text-emerald-700 px-4 py-1 rounded-full text-sm font-medium mb-4">
                            Powerful Tools
                        </span>
                        <h2 className="text-4xl font-extrabold text-gray-900 mb-4">
                            Features that Drive Impact
                        </h2>
                        <p className="text-gray-500 max-w-lg mx-auto">
                            Everything you need to organize, participate in, and measure cleanup drives.
                        </p>
                    </div>

                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        <FeatureCard
                            icon={<ScanLine size={28} />}
                            title="AI Waste Detection"
                            description="Upload photos and let AI classify waste types and estimate weight automatically."
                            color="bg-violet-100 text-violet-600"
                        />
                        <FeatureCard
                            icon={<Trophy size={28} />}
                            title="Leaderboard"
                            description="Compete with other volunteers. Earn points for every event and waste report."
                            color="bg-amber-100 text-amber-600"
                        />
                        <FeatureCard
                            icon={<MapPin size={28} />}
                            title="Map-Based Events"
                            description="Interactive Google Maps integration to discover and pin cleanup events."
                            color="bg-blue-100 text-blue-600"
                        />
                        <FeatureCard
                            icon={<Award size={28} />}
                            title="Certificate Generation"
                            description="Get auto-generated PDF certificates for every event you participate in."
                            color="bg-green-100 text-green-600"
                        />
                        <FeatureCard
                            icon={<Bot size={28} />}
                            title="Support Chatbot"
                            description="AI-powered chatbot to answer questions about events, waste, and the platform."
                            color="bg-pink-100 text-pink-600"
                        />
                        <FeatureCard
                            icon={<Shield size={28} />}
                            title="Fraud Prevention"
                            description="Fraud scoring on waste reports to ensure data integrity and fair play."
                            color="bg-red-100 text-red-600"
                        />
                    </div>
                </div>
            </section>

            {/* ─── Top Organizers ─── */}
            {topOrganizers.length > 0 && (
                <section className="py-20 px-4 bg-white">
                    <div className="container mx-auto max-w-6xl">
                        <div className="flex items-end justify-between gap-4 mb-10">
                            <div>
                                <span className="inline-block bg-blue-100 text-blue-700 px-4 py-1 rounded-full text-sm font-medium mb-4">
                                    Trusted Organizers
                                </span>
                                <h2 className="text-4xl font-extrabold text-gray-900">
                                    Top Organizers
                                </h2>
                                <p className="text-gray-500 mt-2 max-w-xl">
                                    Based on trust score (ratings, completion, turnout) and verification status.
                                </p>
                            </div>
                            <Link
                                href="/events?sortBy=nearest"
                                className="text-sm font-medium text-green-600 hover:text-green-700"
                            >
                                Browse events →
                            </Link>
                        </div>

                        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                            {topOrganizers.map((o) => (
                                <Link
                                    key={o.id}
                                    href={`/organizers/${o.id}`}
                                    className="bg-gray-50 rounded-2xl border border-gray-100 p-6 hover:shadow-lg hover:-translate-y-0.5 transition-all"
                                >
                                    <div className="flex items-center gap-3">
                                        {o.image ? (
                                            <img
                                                src={o.image}
                                                alt=""
                                                className="h-12 w-12 rounded-2xl object-cover"
                                            />
                                        ) : (
                                            <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center text-white font-bold">
                                                {o.name?.[0]}
                                            </div>
                                        )}
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-2">
                                                <p className="font-bold text-gray-900 truncate">
                                                    {o.name}
                                                </p>
                                                <BadgeCheck
                                                    size={18}
                                                    className="text-blue-500"
                                                />
                                            </div>
                                            <p className="text-xs text-gray-500">
                                                Trust {o.trustScore}/100 • Rating{" "}
                                                {o.averageRating > 0
                                                    ? o.averageRating.toFixed(1)
                                                    : "N/A"}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="mt-4 w-full bg-white rounded-full h-2.5 border border-gray-100">
                                        <div
                                            className="h-2.5 rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500"
                                            style={{ width: `${Math.min(100, Math.max(0, o.trustScore))}%` }}
                                        />
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* ─── CTA Banner ─── */}
            <section className="py-20 px-4 bg-gradient-to-r from-green-600 to-emerald-600 text-white">
                <div className="container mx-auto max-w-4xl text-center">
                    <h2 className="text-4xl font-extrabold mb-4">Ready to Make a Difference?</h2>
                    <p className="text-green-100 text-lg mb-8 max-w-2xl mx-auto">
                        Join thousands of volunteers who are cleaning up their communities
                        and tracking their positive impact on the planet.
                    </p>
                    <Link
                        href="/register"
                        className="inline-flex items-center gap-2 bg-white text-green-700 px-8 py-4 rounded-xl font-bold text-lg hover:bg-green-50 transition-all shadow-lg"
                    >
                        Get Started Free <ArrowRight size={20} />
                    </Link>
                </div>
            </section>
        </div>
    );
}

/* ────────────────────── Sub-components ────────────────────── */

function StatCard({
    value,
    suffix,
    label,
    icon,
}: {
    value: number;
    suffix?: string;
    label: string;
    icon: React.ReactNode;
}) {
    return (
        <div className="text-center">
            <div className="flex justify-center mb-2">{icon}</div>
            <p className="text-3xl md:text-4xl font-extrabold text-gray-900">
                {value.toLocaleString()}
                {suffix}
            </p>
            <p className="text-sm text-gray-500 mt-1">{label}</p>
        </div>
    );
}

function StepCard({
    step,
    icon,
    title,
    description,
}: {
    step: string;
    icon: React.ReactNode;
    title: string;
    description: string;
}) {
    return (
        <div className="relative bg-white rounded-2xl p-8 border border-gray-100 hover:shadow-lg transition-shadow group">
            <span className="absolute top-6 right-6 text-5xl font-extrabold text-gray-100 group-hover:text-green-100 transition-colors">
                {step}
            </span>
            <div className="bg-green-50 w-14 h-14 rounded-xl flex items-center justify-center mb-5 group-hover:bg-green-100 transition-colors">
                {icon}
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">{title}</h3>
            <p className="text-gray-500 leading-relaxed">{description}</p>
        </div>
    );
}

function FeatureCard({
    icon,
    title,
    description,
    color,
}: {
    icon: React.ReactNode;
    title: string;
    description: string;
    color: string;
}) {
    return (
        <div className="bg-white rounded-2xl p-6 border border-gray-100 hover:shadow-lg hover:-translate-y-1 transition-all">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${color}`}>
                {icon}
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">{title}</h3>
            <p className="text-sm text-gray-500 leading-relaxed">{description}</p>
        </div>
    );
}
