"use client";

import CountUp from "@/components/stats/CountUp";
import WasteBreakdownChart from "@/components/stats/WasteBreakdownChart";
import MonthlyWasteChart from "@/components/stats/MonthlyWasteChart";
import { Recycle, CalendarDays, Users, Leaf, BarChart3, PieChart } from "lucide-react";

interface Props {
    totalWasteKg: number;
    totalEvents: number;
    totalVolunteers: number;
    co2Saved: number;
    wasteBreakdown: { name: string; value: number }[];
    monthlyWaste: { month: string; kg: number }[];
}

export default function StatsClientSection({
    totalWasteKg,
    totalEvents,
    totalVolunteers,
    co2Saved,
    wasteBreakdown,
    monthlyWaste,
}: Props) {
    return (
        <>
            {/* Counter Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6 max-w-4xl mx-auto mb-0">
                <CounterCard
                    icon={<Recycle size={24} />}
                    end={totalWasteKg}
                    suffix=" kg"
                    label="Waste Collected"
                />
                <CounterCard
                    icon={<CalendarDays size={24} />}
                    end={totalEvents}
                    label="Cleanup Events"
                />
                <CounterCard
                    icon={<Users size={24} />}
                    end={totalVolunteers}
                    label="Volunteers"
                />
                <CounterCard
                    icon={<Leaf size={24} />}
                    end={co2Saved}
                    suffix=" kg"
                    label="CO₂ Saved"
                />
            </div>

            {/* Charts Section (below hero) */}
            <div className="container mx-auto max-w-6xl px-4 lg:px-8 mt-16">
                <div className="grid lg:grid-cols-2 gap-8 -mb-32 relative z-10">
                    {/* Pie Chart */}
                    <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-lg">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="bg-green-100 p-2 rounded-xl">
                                <PieChart size={18} className="text-green-600" />
                            </div>
                            <h3 className="font-bold text-gray-900 text-lg">Waste Type Breakdown</h3>
                        </div>
                        <WasteBreakdownChart data={wasteBreakdown} />
                    </div>

                    {/* Bar Chart */}
                    <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-lg">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="bg-emerald-100 p-2 rounded-xl">
                                <BarChart3 size={18} className="text-emerald-600" />
                            </div>
                            <h3 className="font-bold text-gray-900 text-lg">Monthly Collection</h3>
                        </div>
                        <MonthlyWasteChart data={monthlyWaste} />
                    </div>
                </div>
            </div>
        </>
    );
}

function CounterCard({
    icon,
    end,
    suffix,
    label,
}: {
    icon: React.ReactNode;
    end: number;
    suffix?: string;
    label: string;
}) {
    return (
        <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-5 border border-white/10">
            <div className="text-green-200 mb-2">{icon}</div>
            <CountUp
                end={end}
                suffix={suffix}
                className="text-3xl md:text-4xl font-extrabold text-white block"
            />
            <p className="text-green-200 text-sm mt-1">{label}</p>
        </div>
    );
}
