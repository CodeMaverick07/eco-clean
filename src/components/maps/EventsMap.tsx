"use client";

import dynamic from "next/dynamic";

export interface EventsMapEvent {
    id: string;
    title: string;
    latitude: number;
    longitude: number;
    location?: string;
    date?: string;
    status?: string;
}

export interface EventsMapProps {
    events: EventsMapEvent[];
    userLat?: number;
    userLng?: number;
    className?: string;
}

export default function EventsMap({
    events,
    userLat,
    userLng,
    className = "w-full h-[420px] rounded-2xl",
}: EventsMapProps) {
    const EventsMapLeaflet = dynamic(() => import("./EventsMapLeaflet"), {
        ssr: false,
        loading: () => (
            <div className="w-full h-[420px] rounded-2xl flex items-center justify-center bg-gray-100 text-sm text-gray-500">
                Loading map...
            </div>
        ),
    });

    return <EventsMapLeaflet events={events} userLat={userLat} userLng={userLng} className={className} />;
}

