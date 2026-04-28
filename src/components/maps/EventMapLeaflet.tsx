"use client";

import { useMemo, useState } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMapEvents } from "react-leaflet";
import L from "leaflet";

interface EventMapProps {
    latitude: number;
    longitude: number;
    title?: string;
    location?: string;
    className?: string;
    interactive?: boolean;
    onLocationSelect?: (lat: number, lng: number, address: string) => void;
}

export default function EventMapLeaflet({
    latitude,
    longitude,
    title,
    location,
    className = "w-full h-64 rounded-xl",
    interactive = false,
    onLocationSelect,
}: EventMapProps) {
    const markerIcon = useMemo(
        () =>
            L.divIcon({
                className: "event-map-marker",
                html: '<div style="width:14px;height:14px;background:#16a34a;border:2px solid #fff;border-radius:9999px;box-shadow:0 1px 4px rgba(0,0,0,.35)"></div>',
                iconSize: [14, 14],
                iconAnchor: [7, 7],
            }),
        []
    );

    return (
        <MapContainer
            center={[latitude, longitude]}
            zoom={14}
            scrollWheelZoom={interactive}
            className={className}
        >
            <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <Marker position={[latitude, longitude]} icon={markerIcon}>
                <Popup>
                    <div className="text-sm">
                        <p className="font-semibold">{title || "Event"}</p>
                        {location ? <p className="text-gray-500">{location}</p> : null}
                    </div>
                </Popup>
            </Marker>
            {interactive && onLocationSelect ? (
                <MapClickHandler onLocationSelect={onLocationSelect} markerIcon={markerIcon} />
            ) : null}
        </MapContainer>
    );
}

function MapClickHandler({
    onLocationSelect,
    markerIcon,
}: {
    onLocationSelect: (lat: number, lng: number, address: string) => void;
    markerIcon: L.DivIcon;
}) {
    const [selected, setSelected] = useState<[number, number] | null>(null);
    useMapEvents({
        click: async (e) => {
            const lat = e.latlng.lat;
            const lng = e.latlng.lng;
            setSelected([lat, lng]);
            let address = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
            try {
                const res = await fetch(
                    `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`
                );
                if (res.ok) {
                    const data = await res.json();
                    if (data?.display_name) address = data.display_name;
                }
            } catch {
                // Keep lat/lng fallback if reverse geocoding fails.
            }
            onLocationSelect(lat, lng, address);
        },
    });
    if (!selected) return null;
    return <Marker position={selected} icon={markerIcon} />;
}

