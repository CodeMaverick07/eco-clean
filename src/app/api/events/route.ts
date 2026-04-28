import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";

function haversineDistance(
    lat1: number, lon1: number,
    lat2: number, lon2: number
): number {
    const R = 6371; // km
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
    const limit = Math.min(50, parseInt(searchParams.get("limit") || "9"));
    const status = searchParams.get("status");
    const q = searchParams.get("q");
    const dateFrom = searchParams.get("dateFrom");
    const dateTo = searchParams.get("dateTo");
    const sortBy = searchParams.get("sortBy") || "soonest";
    const userLat = parseFloat(searchParams.get("lat") || "0");
    const userLng = parseFloat(searchParams.get("lng") || "0");
    const distanceKm = parseFloat(searchParams.get("distance") || "0");

    const where: any = {};

    if (status && status !== "ALL") {
        where.status = status.toUpperCase();
    }

    if (q) {
        where.OR = [
            { title: { contains: q, mode: "insensitive" } },
            { location: { contains: q, mode: "insensitive" } },
            { organizer: { name: { contains: q, mode: "insensitive" } } },
        ];
    }

    if (dateFrom) {
        where.date = { ...(where.date || {}), gte: new Date(dateFrom) };
    }
    if (dateTo) {
        where.date = { ...(where.date || {}), lte: new Date(dateTo) };
    }

    // Determine orderBy
    let orderBy: any = { date: "asc" };
    if (sortBy === "mostParticipants") {
        orderBy = { participants: { _count: "desc" } };
    } else if (sortBy === "highestGoal") {
        orderBy = { wasteGoalKg: "desc" };
    } else if (sortBy === "soonest") {
        orderBy = { date: "asc" };
    }

    // If distance filter or nearest sort, fetch all matching then filter/sort in JS
    const needsGeo = (distanceKm > 0 && userLat !== 0) || sortBy === "nearest";

    if (needsGeo) {
        const allEvents = await prisma.event.findMany({
            where,
            include: {
                organizer: { select: { id: true, name: true, image: true } },
                _count: { select: { participants: true } },
            },
        });

        let withDistance = allEvents.map((e) => ({
            ...e,
            distance: haversineDistance(userLat, userLng, e.latitude, e.longitude),
        }));

        // Distance filter
        if (distanceKm > 0) {
            withDistance = withDistance.filter((e) => e.distance <= distanceKm);
        }

        // Sort
        if (sortBy === "nearest") {
            withDistance.sort((a, b) => a.distance - b.distance);
        } else if (sortBy === "soonest") {
            withDistance.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        }

        const total = withDistance.length;
        const paginated = withDistance.slice((page - 1) * limit, page * limit);

        return NextResponse.json({
            events: paginated,
            pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
        });
    }

    const [events, total] = await Promise.all([
        prisma.event.findMany({
            where,
            orderBy,
            skip: (page - 1) * limit,
            take: limit,
            include: {
                organizer: { select: { id: true, name: true, image: true } },
                _count: { select: { participants: true } },
            },
        }),
        prisma.event.count({ where }),
    ]);

    return NextResponse.json({
        events,
        pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
}

export async function POST(request: Request) {
    const session = await auth();
    if (!session?.user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (session.user.role !== "ORGANIZER" && session.user.role !== "ADMIN") {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    try {
        const body = await request.json();
        const { title, description, location, latitude, longitude, date, wasteGoalKg, coverImage } = body;

        if (!title || !description || !location || !date || !wasteGoalKg) {
            return NextResponse.json(
                { error: "Missing required fields" },
                { status: 400 }
            );
        }

        const event = await prisma.event.create({
            data: {
                title,
                description,
                location,
                latitude: latitude || 0,
                longitude: longitude || 0,
                date: new Date(date),
                wasteGoalKg: parseFloat(wasteGoalKg),
                coverImage: coverImage || null,
                organizerId: session.user.id,
            },
        });

        return NextResponse.json(event, { status: 201 });
    } catch (error) {
        console.error("Event creation error:", error);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 }
        );
    }
}
