import Link from "next/link";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import {
    ArrowLeft,
    ShieldCheck,
    BookOpen,
    GraduationCap,
} from "lucide-react";
import TrainingTabs from "./TrainingTabs";

async function getTrainingStatus() {
    const session = await auth();
    if (!session?.user?.id) return { isLoggedIn: false, trainingCompleted: false };

    const user = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { trainingCompleted: true },
    });

    return { isLoggedIn: true, trainingCompleted: user?.trainingCompleted ?? false };
}

export default async function TrainingPage() {
    const { isLoggedIn, trainingCompleted } = await getTrainingStatus();

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Hero */}
            <section className="relative bg-gradient-to-br from-indigo-600 via-purple-600 to-violet-600 text-white overflow-hidden">
                <div className="absolute inset-0">
                    <div className="absolute top-10 left-10 w-72 h-72 bg-white/5 rounded-full blur-3xl" />
                    <div className="absolute bottom-0 right-0 w-96 h-96 bg-purple-400/10 rounded-full blur-3xl" />
                </div>

                <div className="relative container mx-auto max-w-6xl px-4 lg:px-8 py-16 md:py-24">
                    <Link
                        href="/"
                        className="inline-flex items-center gap-2 text-white/70 hover:text-white transition-colors text-sm mb-8"
                    >
                        <ArrowLeft size={16} /> Back to Home
                    </Link>

                    <div className="flex items-center gap-4 mb-4">
                        <div className="p-3 bg-white/10 rounded-2xl backdrop-blur-sm">
                            <GraduationCap size={32} />
                        </div>
                        <div>
                            <h1 className="text-4xl md:text-5xl font-extrabold">
                                Training &amp; Safety
                            </h1>
                            <p className="text-lg text-white/70 mt-1">
                                Everything you need to know before your next cleanup
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap gap-4 mt-8">
                        <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm px-4 py-2 rounded-xl text-sm">
                            <BookOpen size={16} /> 4 Modules
                        </div>
                        <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm px-4 py-2 rounded-xl text-sm">
                            <ShieldCheck size={16} /> Safety Certified
                        </div>
                        <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm px-4 py-2 rounded-xl text-sm">
                            🏆 20 Bonus Points
                        </div>
                    </div>
                </div>
            </section>

            {/* Content */}
            <div className="container mx-auto max-w-6xl px-4 lg:px-8 py-12">
                <TrainingTabs
                    isLoggedIn={isLoggedIn}
                    trainingCompleted={trainingCompleted}
                />
            </div>
        </div>
    );
}
