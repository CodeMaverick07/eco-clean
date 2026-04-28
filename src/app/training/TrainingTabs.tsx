"use client";

import { useState, useTransition } from "react";
import {
    Recycle,
    Wine,
    Cog,
    Leaf,
    AlertTriangle,
    ShieldCheck,
    HardHat,
    Eye,
    Zap,
    Battery,
    Monitor,
    Syringe,
    ChevronDown,
    Check,
    CheckCircle2,
    Trophy,
    Loader2,
} from "lucide-react";
import { completeTraining } from "@/app/actions/training";

/* ─── Types ─── */
interface TrainingTabsProps {
    isLoggedIn: boolean;
    trainingCompleted: boolean;
}

const TABS = [
    { id: "segregation", label: "Waste Segregation", icon: Recycle },
    { id: "safety", label: "Safety Gear", icon: ShieldCheck },
    { id: "hazardous", label: "Hazardous Waste", icon: AlertTriangle },
    { id: "faqs", label: "FAQs", icon: HardHat },
] as const;

type TabId = (typeof TABS)[number]["id"];

/* ─── Main Component ─── */
export default function TrainingTabs({ isLoggedIn, trainingCompleted }: TrainingTabsProps) {
    const [activeTab, setActiveTab] = useState<TabId>("segregation");
    const [completed, setCompleted] = useState(trainingCompleted);
    const [message, setMessage] = useState("");
    const [isPending, startTransition] = useTransition();

    // Track which tabs the user has visited
    const [visitedTabs, setVisitedTabs] = useState<Set<TabId>>(new Set(["segregation"]));

    function handleTabChange(tab: TabId) {
        setActiveTab(tab);
        setVisitedTabs((prev) => new Set(prev).add(tab));
    }

    const allTabsVisited = TABS.every((t) => visitedTabs.has(t.id));

    function handleComplete() {
        startTransition(async () => {
            const result = await completeTraining();
            if (result.success) {
                setCompleted(true);
                setMessage(result.success);
            } else {
                setMessage(result.error || "Something went wrong");
            }
        });
    }

    return (
        <div>
            {/* Tab navigation */}
            <div className="flex flex-wrap gap-2 mb-8 bg-white rounded-xl p-2 border border-gray-200 shadow-sm">
                {TABS.map((tab) => {
                    const Icon = tab.icon;
                    const isActive = activeTab === tab.id;
                    const isVisited = visitedTabs.has(tab.id);
                    return (
                        <button
                            key={tab.id}
                            onClick={() => handleTabChange(tab.id)}
                            className={`flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium transition-all flex-1 min-w-[140px] justify-center ${isActive
                                    ? "bg-indigo-600 text-white shadow-lg shadow-indigo-200"
                                    : isVisited
                                        ? "bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                                        : "text-gray-600 hover:bg-gray-100"
                                }`}
                        >
                            <Icon size={18} />
                            {tab.label}
                            {isVisited && !isActive && (
                                <Check size={14} className="text-green-500" />
                            )}
                        </button>
                    );
                })}
            </div>

            {/* Tab content */}
            <div className="mb-12">
                {activeTab === "segregation" && <WasteSegregationTab />}
                {activeTab === "safety" && <SafetyGearTab />}
                {activeTab === "hazardous" && <HazardousWasteTab />}
                {activeTab === "faqs" && <FAQsTab />}
            </div>

            {/* Training Complete Button */}
            <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-2xl border border-indigo-100 p-8 text-center">
                {completed ? (
                    <div className="flex flex-col items-center gap-3">
                        <CheckCircle2 size={48} className="text-green-500" />
                        <h3 className="text-xl font-bold text-gray-900">
                            Training Completed! 🎉
                        </h3>
                        <p className="text-gray-600">
                            You've earned your 20 bonus points. Stay safe out there!
                        </p>
                    </div>
                ) : (
                    <div className="flex flex-col items-center gap-4">
                        <Trophy size={48} className="text-indigo-500" />
                        <h3 className="text-xl font-bold text-gray-900">
                            Ready to earn 20 bonus points?
                        </h3>
                        <p className="text-gray-600 max-w-md">
                            {allTabsVisited
                                ? "You've reviewed all the modules. Mark your training as complete!"
                                : "Visit all 4 tabs to unlock the Training Complete button."}
                        </p>
                        {isLoggedIn ? (
                            <button
                                onClick={handleComplete}
                                disabled={!allTabsVisited || isPending}
                                className="inline-flex items-center gap-2 bg-indigo-600 text-white px-8 py-3 rounded-xl font-bold text-lg hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
                            >
                                {isPending ? (
                                    <>
                                        <Loader2 size={20} className="animate-spin" />
                                        Processing…
                                    </>
                                ) : (
                                    <>
                                        <CheckCircle2 size={20} />
                                        Training Complete
                                    </>
                                )}
                            </button>
                        ) : (
                            <p className="text-sm text-gray-500">
                                Sign in to earn bonus points for completing training.
                            </p>
                        )}
                        {message && (
                            <p className="text-sm font-medium text-red-600 mt-2">{message}</p>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

/* ═══════════════════════════════════════════════ */
/*  TAB 1 — WASTE SEGREGATION                     */
/* ═══════════════════════════════════════════════ */

const WASTE_TYPES = [
    {
        name: "Plastic",
        color: "bg-blue-500",
        lightBg: "bg-blue-50",
        border: "border-blue-200",
        textColor: "text-blue-700",
        icon: Recycle,
        examples: ["PET bottles", "Plastic bags", "Food wrappers", "Straws", "Containers"],
        disposal: "Rinse clean, remove labels if possible, crush to save space, and place in the plastics recycling bin.",
    },
    {
        name: "Glass",
        color: "bg-green-500",
        lightBg: "bg-green-50",
        border: "border-green-200",
        textColor: "text-green-700",
        icon: Wine,
        examples: ["Bottles", "Jars", "Broken glass", "Window panes", "Light bulbs (non-CFL)"],
        disposal: "Separate by color if required. Wrap broken glass in newspaper before disposal. Never mix with regular waste.",
    },
    {
        name: "Metal",
        color: "bg-gray-500",
        lightBg: "bg-gray-50",
        border: "border-gray-200",
        textColor: "text-gray-700",
        icon: Cog,
        examples: ["Aluminum cans", "Tin cans", "Bottle caps", "Foil", "Scrap metal"],
        disposal: "Rinse cans, flatten if possible, and separate from other recyclables. Keep sharp edges covered.",
    },
    {
        name: "Organic",
        color: "bg-amber-600",
        lightBg: "bg-amber-50",
        border: "border-amber-200",
        textColor: "text-amber-700",
        icon: Leaf,
        examples: ["Food scraps", "Garden waste", "Paper napkins", "Wood chips", "Leaves"],
        disposal: "Compost organic waste when possible. Separate from non-biodegradable materials. Avoid adding dairy or meat to home compost.",
    },
    {
        name: "Hazardous",
        color: "bg-red-500",
        lightBg: "bg-red-50",
        border: "border-red-200",
        textColor: "text-red-700",
        icon: AlertTriangle,
        examples: ["Batteries", "Paint cans", "Chemicals", "Needles", "Electronics"],
        disposal: "NEVER mix with regular waste. Use designated hazardous waste drop-off points. Wear gloves when handling.",
    },
];

function WasteSegregationTab() {
    return (
        <div>
            <div className="mb-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Waste Segregation Guide</h2>
                <p className="text-gray-600">Learn how to properly identify and sort different types of waste for maximum recycling effectiveness.</p>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {WASTE_TYPES.map((type) => {
                    const Icon = type.icon;
                    return (
                        <div
                            key={type.name}
                            className={`rounded-2xl border-2 ${type.border} ${type.lightBg} p-6 hover:shadow-lg transition-all hover:-translate-y-1`}
                        >
                            <div className="flex items-center gap-3 mb-4">
                                <div className={`p-2.5 rounded-xl ${type.color} text-white`}>
                                    <Icon size={22} />
                                </div>
                                <h3 className={`text-lg font-bold ${type.textColor}`}>{type.name}</h3>
                            </div>

                            <div className="mb-4">
                                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Examples</p>
                                <ul className="space-y-1">
                                    {type.examples.map((ex) => (
                                        <li key={ex} className="flex items-center gap-2 text-sm text-gray-700">
                                            <span className={`w-1.5 h-1.5 rounded-full ${type.color}`} />
                                            {ex}
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <div className={`bg-white/60 rounded-xl p-3 border ${type.border}`}>
                                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">How to Dispose</p>
                                <p className="text-sm text-gray-700 leading-relaxed">{type.disposal}</p>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

/* ═══════════════════════════════════════════════ */
/*  TAB 2 — SAFETY GEAR                           */
/* ═══════════════════════════════════════════════ */

const SAFETY_GEAR = [
    {
        name: "Protective Gloves",
        icon: "🧤",
        description: "Cut-resistant, waterproof gloves protect your hands from sharp objects, chemicals, and biological contaminants commonly found in waste.",
        tips: ["Choose puncture-resistant gloves", "Replace when torn or worn", "Wash hands after removing gloves"],
    },
    {
        name: "Face Mask / Respirator",
        icon: "😷",
        description: "An N95 or similar mask prevents inhalation of dust, mold spores, and potentially harmful airborne particles during cleanup.",
        tips: ["Use N95 for dusty environments", "Replace after each event", "Ensure a snug fit around nose and chin"],
    },
    {
        name: "Safety Boots",
        icon: "🥾",
        description: "Steel-toe or reinforced boots protect your feet from heavy objects, sharp debris, and wet or uneven terrain.",
        tips: ["Choose waterproof boots for beach/river cleanups", "Ensure ankle support", "Inspect sole tread regularly"],
    },
    {
        name: "High-Visibility Vest",
        icon: "🦺",
        description: "A bright, reflective vest ensures you're visible to drivers and other volunteers, especially during roadside or dawn/dusk cleanups.",
        tips: ["Wear during all outdoor events", "Ensure reflective strips are intact", "Choose ANSI-rated vests for roadside work"],
    },
    {
        name: "Eye Protection",
        icon: "🥽",
        description: "Safety goggles or glasses shield your eyes from flying debris, dust, and chemical splashes when handling waste.",
        tips: ["Use anti-fog lenses", "Ensure side coverage", "Clean after each use"],
    },
];

function SafetyGearTab() {
    const [checklist, setChecklist] = useState<Record<string, boolean>>({});

    const toggleItem = (name: string) => {
        setChecklist((prev) => ({ ...prev, [name]: !prev[name] }));
    };

    const checkedCount = Object.values(checklist).filter(Boolean).length;

    return (
        <div>
            <div className="mb-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Safety Gear Guide</h2>
                <p className="text-gray-600">
                    Essential protective equipment for every cleanup volunteer. Never attend an event without proper gear!
                </p>
            </div>

            {/* Pre-event Checklist */}
            <div className="bg-white rounded-2xl border border-indigo-200 p-6 mb-8 shadow-sm">
                <h3 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
                    <CheckCircle2 size={20} className="text-indigo-500" />
                    Pre-Event Safety Checklist
                    <span className="ml-auto text-sm font-normal text-gray-500">
                        {checkedCount}/{SAFETY_GEAR.length} items
                    </span>
                </h3>
                <div className="w-full bg-gray-100 rounded-full h-2 mb-4">
                    <div
                        className="bg-indigo-500 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${(checkedCount / SAFETY_GEAR.length) * 100}%` }}
                    />
                </div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {SAFETY_GEAR.map((gear) => (
                        <button
                            key={gear.name}
                            onClick={() => toggleItem(gear.name)}
                            className={`flex items-center gap-3 p-3 rounded-xl border-2 transition-all text-left ${checklist[gear.name]
                                    ? "border-green-300 bg-green-50"
                                    : "border-gray-200 bg-gray-50 hover:border-indigo-200"
                                }`}
                        >
                            <span className="text-2xl">{gear.icon}</span>
                            <span className={`text-sm font-medium ${checklist[gear.name] ? "text-green-700" : "text-gray-700"}`}>
                                {gear.name}
                            </span>
                            {checklist[gear.name] && <Check size={16} className="text-green-500 ml-auto" />}
                        </button>
                    ))}
                </div>
                {checkedCount === SAFETY_GEAR.length && (
                    <p className="text-sm text-green-600 font-medium mt-4 text-center">
                        ✅ All gear checked! You&apos;re ready for the cleanup!
                    </p>
                )}
            </div>

            {/* Gear Cards */}
            <div className="space-y-6">
                {SAFETY_GEAR.map((gear, idx) => (
                    <div
                        key={gear.name}
                        className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-all flex gap-6 items-start"
                    >
                        <div className="flex-shrink-0 w-16 h-16 bg-indigo-50 rounded-2xl flex items-center justify-center text-3xl">
                            {gear.icon}
                        </div>
                        <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                                <span className="bg-indigo-100 text-indigo-700 text-xs font-bold px-2 py-0.5 rounded-full">
                                    Step {idx + 1}
                                </span>
                                <h3 className="font-bold text-gray-900">{gear.name}</h3>
                            </div>
                            <p className="text-sm text-gray-600 leading-relaxed mb-3">{gear.description}</p>
                            <ul className="space-y-1">
                                {gear.tips.map((tip) => (
                                    <li key={tip} className="flex items-center gap-2 text-sm text-gray-700">
                                        <Check size={14} className="text-green-500 flex-shrink-0" />
                                        {tip}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

/* ═══════════════════════════════════════════════ */
/*  TAB 3 — HAZARDOUS WASTE                       */
/* ═══════════════════════════════════════════════ */

const HAZARDOUS_ITEMS = [
    {
        name: "Sharps / Needles",
        icon: Syringe,
        dos: [
            "Use a grabber tool — never pick up by hand",
            "Place in a puncture-proof container",
            "Report the find to event organizers immediately",
            "Mark the location for professional cleanup",
        ],
        donts: [
            "Never recap or bend needles",
            "Don't place in regular waste bags",
            "Don't attempt to identify contents",
            "Never let children handle sharps",
        ],
    },
    {
        name: "Chemical Containers",
        icon: AlertTriangle,
        dos: [
            "Leave sealed containers untouched",
            "Note the location and report to organizer",
            "Wear chemical-resistant gloves if you must move it",
            "Keep distance and stay upwind",
        ],
        donts: [
            "Don't open or sniff unknown containers",
            "Don't pour contents into drains or soil",
            "Don't mix chemicals together",
            "Never burn or crush chemical waste",
        ],
    },
    {
        name: "Electronic Waste",
        icon: Monitor,
        dos: [
            "Collect in separate e-waste containers",
            "Remove batteries if safely accessible",
            "Take to certified e-waste recyclers",
            "Handle CRT monitors with care (lead risk)",
        ],
        donts: [
            "Don't break open electronics",
            "Don't throw e-waste in general bins",
            "Don't burn circuit boards or cables",
            "Don't expose batteries to heat or water",
        ],
    },
    {
        name: "Batteries",
        icon: Battery,
        dos: [
            "Collect in a dedicated battery container",
            "Tape terminals of lithium batteries",
            "Sort by type (alkaline, lithium, lead-acid)",
            "Deliver to authorized recycling centers",
        ],
        donts: [
            "Don't crush or puncture batteries",
            "Don't expose to extreme heat or fire",
            "Don't place in regular recycling",
            "Don't mix used and new batteries",
        ],
    },
];

function HazardousWasteTab() {
    return (
        <div>
            <div className="mb-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Hazardous Waste Handling</h2>
                <p className="text-gray-600">
                    Critical safety guidelines for handling dangerous materials during cleanup events.
                </p>
            </div>

            {/* Warning Banner */}
            <div className="bg-red-50 border-2 border-red-200 rounded-2xl p-5 mb-8 flex items-start gap-4">
                <AlertTriangle size={24} className="text-red-500 flex-shrink-0 mt-0.5" />
                <div>
                    <h3 className="font-bold text-red-800 mb-1">⚠️ Important Safety Warning</h3>
                    <p className="text-sm text-red-700">
                        If you encounter hazardous waste, DO NOT attempt to handle it unless you have proper training and equipment.
                        Report it to your event organizer or local authorities immediately. Your safety comes first!
                    </p>
                </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
                {HAZARDOUS_ITEMS.map((item) => {
                    const Icon = item.icon;
                    return (
                        <div
                            key={item.name}
                            className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden"
                        >
                            {/* Header */}
                            <div className="bg-gradient-to-r from-red-500 to-orange-500 p-4 flex items-center gap-3 text-white">
                                <Icon size={24} />
                                <h3 className="font-bold text-lg">{item.name}</h3>
                            </div>

                            <div className="p-5 space-y-4">
                                {/* DOs */}
                                <div>
                                    <h4 className="text-sm font-bold text-green-700 uppercase tracking-wider mb-2 flex items-center gap-1">
                                        <Check size={14} /> Do&apos;s
                                    </h4>
                                    <ul className="space-y-1.5">
                                        {item.dos.map((d) => (
                                            <li key={d} className="flex items-start gap-2 text-sm text-gray-700">
                                                <span className="w-5 h-5 rounded-full bg-green-100 text-green-600 flex items-center justify-center flex-shrink-0 mt-0.5 text-xs font-bold">
                                                    ✓
                                                </span>
                                                {d}
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                {/* DONTs */}
                                <div>
                                    <h4 className="text-sm font-bold text-red-700 uppercase tracking-wider mb-2 flex items-center gap-1">
                                        <AlertTriangle size={14} /> Don&apos;ts
                                    </h4>
                                    <ul className="space-y-1.5">
                                        {item.donts.map((d) => (
                                            <li key={d} className="flex items-start gap-2 text-sm text-gray-700">
                                                <span className="w-5 h-5 rounded-full bg-red-100 text-red-600 flex items-center justify-center flex-shrink-0 mt-0.5 text-xs font-bold">
                                                    ✗
                                                </span>
                                                {d}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

/* ═══════════════════════════════════════════════ */
/*  TAB 4 — FAQs                                  */
/* ═══════════════════════════════════════════════ */

const FAQS = [
    {
        q: "What should I do if I find hazardous waste during a cleanup?",
        a: "Do not touch it. Mark the location with a flag or cone if available, keep other volunteers away, and immediately report it to your event organizer. They will contact local hazardous waste authorities for proper disposal.",
    },
    {
        q: "Can I attend a cleanup event without gloves?",
        a: "We strongly advise against it. Gloves protect you from sharp objects, toxins, and biological hazards. Most event organizers provide basic gloves, but we recommend bringing your own cut-resistant pair for maximum protection.",
    },
    {
        q: "How do I report unsafe conditions at a cleanup site?",
        a: "Use the EcoClean support chat to report unsafe conditions immediately. You can also speak directly to your event organizer. If there's an immediate danger, call local emergency services first.",
    },
    {
        q: "What happens if I get injured during a cleanup event?",
        a: "Seek first aid immediately — every event should have a first-aid kit. Report the injury to the organizer. If serious, call emergency services. Document the incident for insurance purposes.",
    },
    {
        q: "Are children allowed to participate in cleanups?",
        a: "Children under 12 must be accompanied by an adult at all times. Children should only handle low-risk waste (paper, plastic bottles) and must wear all required safety gear. Some hazardous-area cleanups are adults-only.",
    },
    {
        q: "How much waste do I need to collect to earn points?",
        a: "There's no minimum! Every contribution counts. You earn 10 points per kilogram of waste collected, plus a 50-point bonus when your waste report is validated. You also earn 20 points for completing this training module.",
    },
    {
        q: "What should I wear to a cleanup event?",
        a: "Wear long pants, closed-toe shoes (ideally waterproof boots), a hat for sun protection, and sunscreen. Bring your own gloves and high-vis vest. Avoid loose clothing that could get caught on debris.",
    },
    {
        q: "How do I properly segregate waste during an event?",
        a: "Use the separate labeled bins provided at the event site. Sort waste into: Plastics, Glass, Metals, Organic, and Hazardous. If unsure about an item, ask your event organizer. Check the Waste Segregation tab for detailed guidance.",
    },
    {
        q: "Can I bring my own equipment to a cleanup event?",
        a: "Yes! Personal grabber tools, extra bags, and your own safety gear are always welcome. Check with the organizer beforehand if you plan to bring specialized equipment like wheel barrows or nets.",
    },
    {
        q: "What is the Training Complete bonus and how do I earn it?",
        a: "By reading through all four training modules (Waste Segregation, Safety Gear, Hazardous Waste, and FAQs) and clicking the 'Training Complete' button, you earn a one-time bonus of 20 points. This is to encourage all volunteers to familiarize themselves with safety protocols.",
    },
];

function FAQsTab() {
    const [openIndex, setOpenIndex] = useState<number | null>(0);

    return (
        <div>
            <div className="mb-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Frequently Asked Questions</h2>
                <p className="text-gray-600">
                    Common questions from volunteers about safety, waste handling, and EcoClean events.
                </p>
            </div>

            <div className="space-y-3">
                {FAQS.map((faq, idx) => {
                    const isOpen = openIndex === idx;
                    return (
                        <div
                            key={idx}
                            className={`bg-white rounded-xl border transition-all ${isOpen ? "border-indigo-200 shadow-md" : "border-gray-200"
                                }`}
                        >
                            <button
                                onClick={() => setOpenIndex(isOpen ? null : idx)}
                                className="w-full flex items-start gap-3 p-5 text-left"
                            >
                                <span className="flex-shrink-0 w-7 h-7 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center text-sm font-bold mt-0.5">
                                    {idx + 1}
                                </span>
                                <span className="flex-1 font-semibold text-gray-900 text-sm md:text-base">
                                    {faq.q}
                                </span>
                                <ChevronDown
                                    size={18}
                                    className={`text-gray-400 flex-shrink-0 mt-1 transition-transform ${isOpen ? "rotate-180" : ""
                                        }`}
                                />
                            </button>
                            {isOpen && (
                                <div className="px-5 pb-5 pt-0 ml-10">
                                    <p className="text-sm text-gray-600 leading-relaxed">{faq.a}</p>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
