"use client";

import { useMemo } from "react";
import { CircleMarker, MapContainer, Popup, TileLayer } from "react-leaflet";
import { useRouter } from "next/navigation";

export interface EventsMapEvent {
    id: string;
    title: string;
    latitude: number;
    longitude: number;
    location?: string;
    date?: string;
    status?: string;
}

export default function EventsMapLeaflet({
    events,
    userLat,
    userLng,
    className = "w-full h-[420px] rounded-2xl",
}: {
    events: EventsMapEvent[];
    userLat?: number;
    userLng?: number;
    className?: string;
}) {
    const router = useRouter();

    const initialCenter = useMemo(() => {
        if (userLat && userLng) return [userLat, userLng] as [number, number];
        if (events[0]) return [events[0].latitude, events[0].longitude] as [number, number];
        return [20.5937, 78.9629] as [number, number];
    }, [events, userLat, userLng]);

    return (
        <div className="relative">
            <MapContainer center={initialCenter} zoom={userLat && userLng ? 12 : 10} className={className} scrollWheelZoom>
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                {userLat && userLng ? (
                    <CircleMarker center={[userLat, userLng]} radius={7} pathOptions={{ color: "#ffffff", weight: 2, fillColor: "#2563eb", fillOpacity: 1 }}>
                        <Popup>You are here</Popup>
                    </CircleMarker>
                ) : null}
                {events.map((e) => {
                    const isLive = e.status === "ONGOING";
                    return (
                        <CircleMarker
                            key={e.id}
                            center={[e.latitude, e.longitude]}
                            radius={isLive ? 10 : 8}
                            pathOptions={{
                                color: "#ffffff",
                                weight: 2,
                                fillColor: isLive ? "#ef4444" : "#16a34a",
                                fillOpacity: 1,
                            }}
                            eventHandlers={{ click: () => router.push(`/events/${e.id}`) }}
                        >
                            <Popup>
                                <div className="text-sm min-w-[190px]">
                                    <p className="font-semibold text-gray-900">{e.title}</p>
                                    <p className="text-xs mt-1">{isLive ? "🔴 Live" : "📅 Upcoming"}</p>
                                    {e.date ? (
                                        <p className="text-xs text-gray-500 mt-1">
                                            {new Date(e.date).toLocaleString()}
                                        </p>
                                    ) : null}
                                    {e.location ? <p className="text-xs text-gray-500">{e.location}</p> : null}
                                    <a
                                        href={`/events/${e.id}`}
                                        className="inline-block mt-2 px-2.5 py-1 rounded-md bg-green-600 text-white text-xs"
                                    >
                                        View Event
                                    </a>
                                </div>
                            </Popup>
                        </CircleMarker>
                    );
                })}
            </MapContainer>
            <div className="absolute top-3 right-3 bg-white/95 border border-gray-200 rounded-lg px-3 py-2 text-xs text-gray-700 shadow-sm z-[500]">
                <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-green-500" />
                    Upcoming
                </div>
                <div className="flex items-center gap-2 mt-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
                    Ongoing (Live)
                </div>
                <div className="flex items-center gap-2 mt-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                    You are here
                </div>
            </div>
        </div>
    );
}

