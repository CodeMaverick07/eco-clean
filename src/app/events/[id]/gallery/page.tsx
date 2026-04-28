import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Camera } from "lucide-react";
import GalleryClient from "./GalleryClient";

interface Props {
    params: { id: string };
}

export default async function GalleryPage({ params }: Props) {
    const session = await auth();

    const event = await prisma.event.findUnique({
        where: { id: params.id },
        select: {
            id: true,
            title: true,
            organizerId: true,
            gallery: {
                orderBy: { createdAt: "desc" },
                include: {
                    uploadedBy: { select: { name: true, image: true } },
                },
            },
            participants: {
                select: { userId: true },
            },
        },
    });

    if (!event) notFound();

    const isParticipant = session?.user?.id
        ? event.participants.some((p) => p.userId === session.user.id)
        : false;

    const isOrganizerOrAdmin =
        !!session?.user?.id &&
        (session.user.id === event.organizerId || session.user.role === "ADMIN");

    const visibleGallery = isOrganizerOrAdmin
        ? event.gallery
        : event.gallery.filter((g) => g.isApproved);

    const images = visibleGallery.map((img) => ({
        id: img.id,
        src: img.imageUrl,
        caption: img.caption,
        type: img.type,
        isApproved: img.isApproved,
        uploadedBy: img.uploadedBy.name || "Anonymous",
        uploaderImage: img.uploadedBy.image,
        createdAt: img.createdAt.toISOString(),
    }));

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Header */}
            <div className="bg-white border-b border-gray-200">
                <div className="container mx-auto max-w-6xl px-4 lg:px-8 py-6">
                    <Link
                        href={`/events/${params.id}`}
                        className="inline-flex items-center gap-2 text-gray-500 hover:text-gray-700 transition-colors text-sm mb-4"
                    >
                        <ArrowLeft size={16} /> Back to Event
                    </Link>
                    <div className="flex items-center justify-between">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
                                <Camera size={24} className="text-indigo-500" />
                                {event.title} — Photo Gallery
                            </h1>
                            <p className="text-sm text-gray-500 mt-1">
                                {images.length} photo{images.length !== 1 ? "s" : ""}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Content */}
            <div className="container mx-auto max-w-6xl px-4 lg:px-8 py-8">
                <GalleryClient
                    eventId={event.id}
                    images={images}
                    isParticipant={isParticipant}
                    isLoggedIn={!!session?.user}
                    canManage={isOrganizerOrAdmin}
                />
            </div>
        </div>
    );
}
