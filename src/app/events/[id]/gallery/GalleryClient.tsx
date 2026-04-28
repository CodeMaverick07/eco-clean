"use client";

import { useState, useTransition } from "react";
import { format } from "date-fns";
import {
    Upload,
    Filter,
    X,
    User,
    Loader2,
    ImageIcon,
    ChevronLeft,
    ChevronRight,
    ShieldCheck,
    Trash2,
} from "lucide-react";
import Lightbox from "yet-another-react-lightbox";
import "yet-another-react-lightbox/styles.css";
import { uploadGalleryImage } from "@/app/actions/gallery";

/* ─── Types ─── */
interface GalleryImage {
    id: string;
    src: string;
    caption: string | null;
    type: "BEFORE" | "DURING" | "AFTER";
    isApproved?: boolean;
    uploadedBy: string;
    uploaderImage: string | null;
    createdAt: string;
}

interface Props {
    eventId: string;
    images: GalleryImage[];
    isParticipant: boolean;
    isLoggedIn: boolean;
    canManage?: boolean;
}

const FILTER_OPTIONS = [
    { value: "ALL", label: "All Photos" },
    { value: "BEFORE", label: "Before" },
    { value: "DURING", label: "During" },
    { value: "AFTER", label: "After" },
] as const;

const TYPE_COLORS: Record<string, string> = {
    BEFORE: "bg-blue-100 text-blue-700",
    DURING: "bg-amber-100 text-amber-700",
    AFTER: "bg-green-100 text-green-700",
};

export default function GalleryClient({
    eventId,
    images,
    isParticipant,
    isLoggedIn,
    canManage = false,
}: Props) {
    const [filter, setFilter] = useState<string>("ALL");
    const [lightboxOpen, setLightboxOpen] = useState(false);
    const [lightboxIndex, setLightboxIndex] = useState(0);
    const [showUpload, setShowUpload] = useState(false);
    const [isPending, startTransition] = useTransition();
    const [message, setMessage] = useState("");
    const [manageBusyId, setManageBusyId] = useState<string | null>(null);

    const filteredImages = filter === "ALL"
        ? images
        : images.filter((img) => img.type === filter);

    const lightboxSlides = filteredImages.map((img) => ({
        src: img.src,
        alt: img.caption || "Gallery image",
    }));

    function handleImageClick(idx: number) {
        setLightboxIndex(idx);
        setLightboxOpen(true);
    }

    function handleUpload(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const form = e.currentTarget;
        const formData = new FormData(form);
        formData.set("eventId", eventId);

        startTransition(async () => {
            const result = await uploadGalleryImage(formData);
            if (result.success) {
                setMessage(result.success);
                setShowUpload(false);
                form.reset();
                // Page will revalidate via server action
            } else {
                setMessage(result.error || "Upload failed");
            }
        });
    }

    async function uploadFile(file: File) {
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/upload", { method: "POST", body: fd });
        const data = await res.json();
        if (!res.ok) {
            throw new Error(data.error || "Upload failed");
        }
        return data.url as string;
    }

    async function managePhoto(photoId: string, action: "approve" | "remove" | "setType", payload?: any) {
        setManageBusyId(photoId);
        setMessage("");
        try {
            if (action === "remove") {
                const res = await fetch(`/api/gallery/${photoId}`, { method: "DELETE" });
                const data = await res.json().catch(() => ({}));
                if (!res.ok) throw new Error(data.error || "Failed to remove photo");
                setMessage("Photo removed.");
                return;
            }

            const patchBody =
                action === "approve"
                    ? { isApproved: true }
                    : action === "setType"
                        ? { type: payload?.type }
                        : {};

            const res = await fetch(`/api/gallery/${photoId}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(patchBody),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error || "Failed to update photo");
            setMessage(action === "approve" ? "Photo approved." : "Photo updated.");
        } catch (e: any) {
            setMessage(e?.message || "Action failed");
        } finally {
            setManageBusyId(null);
        }
    }

    return (
        <div>
            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                {/* Filters */}
                <div className="flex gap-2">
                    {FILTER_OPTIONS.map((opt) => (
                        <button
                            key={opt.value}
                            onClick={() => setFilter(opt.value)}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${filter === opt.value
                                    ? "bg-indigo-600 text-white shadow-lg shadow-indigo-200"
                                    : "bg-white text-gray-600 border border-gray-200 hover:bg-gray-50"
                                }`}
                        >
                            {opt.label}
                        </button>
                    ))}
                </div>

                {/* Upload button */}
                {isParticipant && (
                    <button
                        onClick={() => setShowUpload(!showUpload)}
                        className="inline-flex items-center gap-2 bg-indigo-600 text-white px-5 py-2.5 rounded-xl font-medium text-sm hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
                    >
                        <Upload size={16} />
                        Upload Photo
                    </button>
                )}
            </div>

            {/* Upload Form */}
            {showUpload && (
                <div className="bg-white rounded-2xl border border-indigo-200 p-6 mb-8 shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="font-bold text-gray-900">Upload a Photo</h3>
                        <button onClick={() => setShowUpload(false)} className="text-gray-400 hover:text-gray-600">
                            <X size={20} />
                        </button>
                    </div>
                    <form onSubmit={handleUpload} className="space-y-4">
                        <div className="grid md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Upload File
                                </label>
                                <input
                                    name="file"
                                    type="file"
                                    accept="image/*"
                                    className="w-full px-4 py-2.5 rounded-lg border border-gray-300 text-sm"
                                    onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (!file) return;
                                        startTransition(async () => {
                                            try {
                                                const url = await uploadFile(file);
                                                const urlInput = (e.currentTarget.form?.elements.namedItem(
                                                    "imageUrl"
                                                ) as HTMLInputElement | null);
                                                if (urlInput) urlInput.value = url;
                                                setMessage("Uploaded. You can now submit the photo.");
                                            } catch (err: any) {
                                                setMessage(err?.message || "Upload failed");
                                            }
                                        });
                                    }}
                                />
                                <p className="text-xs text-gray-400 mt-1">
                                    Or paste an image URL below.
                                </p>
                            </div>
                            <div />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Image URL *
                            </label>
                            <input
                                name="imageUrl"
                                type="url"
                                required
                                placeholder="https://example.com/photo.jpg"
                                className="w-full px-4 py-2.5 rounded-lg border border-gray-300 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Photo Type *
                                </label>
                                <select
                                    name="type"
                                    required
                                    className="w-full px-4 py-2.5 rounded-lg border border-gray-300 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                                >
                                    <option value="BEFORE">Before Cleanup</option>
                                    <option value="DURING">During Cleanup</option>
                                    <option value="AFTER">After Cleanup</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Caption (optional)
                                </label>
                                <input
                                    name="caption"
                                    type="text"
                                    placeholder="Describe the photo…"
                                    className="w-full px-4 py-2.5 rounded-lg border border-gray-300 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                                />
                            </div>
                        </div>
                        <div className="flex justify-end gap-3">
                            <button
                                type="button"
                                onClick={() => setShowUpload(false)}
                                className="px-5 py-2 rounded-lg text-sm font-medium text-gray-600 bg-gray-100 hover:bg-gray-200"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={isPending}
                                className="inline-flex items-center gap-2 bg-indigo-600 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
                            >
                                {isPending ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
                                {isPending ? "Uploading…" : "Upload"}
                            </button>
                        </div>
                    </form>
                    {message && (
                        <p className={`text-sm mt-3 font-medium ${message.includes("success") ? "text-green-600" : "text-red-600"}`}>
                            {message}
                        </p>
                    )}
                </div>
            )}

            {/* Gallery Grid */}
            {filteredImages.length === 0 ? (
                <div className="text-center py-20">
                    <ImageIcon size={48} className="mx-auto text-gray-300 mb-4" />
                    <h3 className="text-lg font-semibold text-gray-500">No photos yet</h3>
                    <p className="text-sm text-gray-400 mt-1">
                        {isParticipant
                            ? "Be the first to upload a photo!"
                            : "Join this event to start uploading photos."}
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {filteredImages.map((img, idx) => (
                        <div
                            key={img.id}
                            onClick={() => handleImageClick(idx)}
                            className="group relative bg-white rounded-xl border border-gray-200 overflow-hidden cursor-pointer hover:shadow-lg hover:-translate-y-0.5 transition-all"
                        >
                            {/* Image */}
                            <div className="aspect-square relative overflow-hidden">
                                <img
                                    src={img.src}
                                    alt={img.caption || "Gallery"}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                                {/* Type badge */}
                                <span className={`absolute top-2 right-2 px-2 py-0.5 rounded-full text-xs font-bold ${TYPE_COLORS[img.type]}`}>
                                    {img.type}
                                </span>
                                {/* Pending badge */}
                                {canManage && img.isApproved === false && (
                                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-xs font-bold bg-gray-900 text-white">
                                        Pending
                                    </span>
                                )}
                                {/* Hover overlay */}
                                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all" />
                            </div>

                            {/* Info */}
                            <div className="p-3">
                                {img.caption && (
                                    <p className="text-sm text-gray-700 font-medium truncate mb-1">
                                        {img.caption}
                                    </p>
                                )}
                                <div className="flex items-center gap-2">
                                    {img.uploaderImage ? (
                                        <img
                                            src={img.uploaderImage}
                                            alt={img.uploadedBy}
                                            className="w-5 h-5 rounded-full object-cover"
                                        />
                                    ) : (
                                        <div className="w-5 h-5 rounded-full bg-gray-200 flex items-center justify-center">
                                            <User size={12} className="text-gray-500" />
                                        </div>
                                    )}
                                    <span className="text-xs text-gray-500 truncate">{img.uploadedBy}</span>
                                    <span className="text-xs text-gray-400 ml-auto">
                                        {format(new Date(img.createdAt), "MMM d")}
                                    </span>
                                </div>

                                {/* Organizer moderation */}
                                {canManage && (
                                    <div
                                        className="mt-3 flex items-center gap-2"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        {img.isApproved === false && (
                                            <button
                                                type="button"
                                                disabled={manageBusyId === img.id}
                                                onClick={() => managePhoto(img.id, "approve")}
                                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-green-50 text-green-700 border border-green-200 hover:bg-green-100 disabled:opacity-50"
                                            >
                                                <ShieldCheck size={14} />
                                                Approve
                                            </button>
                                        )}
                                        <select
                                            disabled={manageBusyId === img.id}
                                            value={img.type}
                                            onChange={(e) =>
                                                managePhoto(img.id, "setType", { type: e.target.value })
                                            }
                                            className="px-2 py-1 rounded-lg text-xs border border-gray-200 bg-white text-gray-700 disabled:opacity-50"
                                        >
                                            <option value="BEFORE">Before</option>
                                            <option value="DURING">During</option>
                                            <option value="AFTER">After</option>
                                        </select>
                                        <button
                                            type="button"
                                            disabled={manageBusyId === img.id}
                                            onClick={() => managePhoto(img.id, "remove")}
                                            className="ml-auto inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 disabled:opacity-50"
                                        >
                                            <Trash2 size={14} />
                                            Remove
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Lightbox */}
            <Lightbox
                open={lightboxOpen}
                close={() => setLightboxOpen(false)}
                index={lightboxIndex}
                slides={lightboxSlides}
            />
        </div>
    );
}
