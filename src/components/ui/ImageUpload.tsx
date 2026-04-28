"use client";

import { useState, useRef, useCallback } from "react";
import { Upload, X, Loader2, ImageIcon } from "lucide-react";

interface ImageUploadProps {
    /** Current image URL (for preview) */
    currentImage?: string | null;
    /** Called with the uploaded image URL */
    onUpload: (url: string) => void;
    /** Optional class for the container */
    className?: string;
    /** Shape of the preview */
    shape?: "rounded" | "square";
}

export default function ImageUpload({
    currentImage,
    onUpload,
    className = "",
    shape = "square",
}: ImageUploadProps) {
    const [preview, setPreview] = useState<string | null>(currentImage || null);
    const [uploading, setUploading] = useState(false);
    const [dragActive, setDragActive] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const processFile = useCallback(
        async (file: File) => {
            if (!file.type.startsWith("image/")) {
                setError("Please upload an image file");
                return;
            }
            if (file.size > 10 * 1024 * 1024) {
                setError("File must be under 10MB");
                return;
            }

            setError(null);
            setUploading(true);

            // Show local preview immediately
            const localPreview = URL.createObjectURL(file);
            setPreview(localPreview);

            try {
                const formData = new FormData();
                formData.append("file", file);

                const res = await fetch("/api/upload", {
                    method: "POST",
                    body: formData,
                });

                if (!res.ok) {
                    const data = await res.json();
                    throw new Error(data.error || "Upload failed");
                }

                const { url } = await res.json();
                setPreview(url);
                onUpload(url);
            } catch (err) {
                setError(
                    err instanceof Error ? err.message : "Upload failed"
                );
                setPreview(currentImage || null);
            } finally {
                setUploading(false);
            }
        },
        [currentImage, onUpload]
    );

    const handleDrag = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === "dragenter" || e.type === "dragover") {
            setDragActive(true);
        } else if (e.type === "dragleave") {
            setDragActive(false);
        }
    }, []);

    const handleDrop = useCallback(
        (e: React.DragEvent) => {
            e.preventDefault();
            e.stopPropagation();
            setDragActive(false);
            const file = e.dataTransfer.files?.[0];
            if (file) processFile(file);
        },
        [processFile]
    );

    const handleFileChange = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            const file = e.target.files?.[0];
            if (file) processFile(file);
        },
        [processFile]
    );

    const clearImage = () => {
        setPreview(null);
        setError(null);
        onUpload("");
        if (fileInputRef.current) fileInputRef.current.value = "";
    };

    const shapeClass = shape === "rounded" ? "rounded-full" : "rounded-xl";

    return (
        <div className={className}>
            {preview ? (
                <div className="relative inline-block">
                    <img
                        src={preview}
                        alt="Uploaded"
                        className={`h-24 w-24 object-cover border-2 border-green-200 ${shapeClass}`}
                    />
                    {uploading && (
                        <div
                            className={`absolute inset-0 bg-black/40 flex items-center justify-center ${shapeClass}`}
                        >
                            <Loader2
                                size={20}
                                className="animate-spin text-white"
                            />
                        </div>
                    )}
                    {!uploading && (
                        <button
                            type="button"
                            onClick={clearImage}
                            className="absolute -top-2 -right-2 h-6 w-6 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center transition-colors shadow-sm"
                        >
                            <X size={12} />
                        </button>
                    )}
                </div>
            ) : (
                <div
                    onDragEnter={handleDrag}
                    onDragLeave={handleDrag}
                    onDragOver={handleDrag}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`flex flex-col items-center justify-center gap-2 p-6 border-2 border-dashed transition-all cursor-pointer rounded-xl ${dragActive
                            ? "border-green-500 bg-green-50"
                            : "border-gray-300 bg-gray-50 hover:bg-gray-100 hover:border-green-400"
                        }`}
                >
                    <div
                        className={`h-10 w-10 rounded-full flex items-center justify-center transition-colors ${dragActive
                                ? "bg-green-200 text-green-700"
                                : "bg-green-100 text-green-600"
                            }`}
                    >
                        {uploading ? (
                            <Loader2 size={20} className="animate-spin" />
                        ) : (
                            <Upload size={20} />
                        )}
                    </div>
                    <div className="text-center">
                        <p className="text-sm font-medium text-gray-600">
                            Drop image here or{" "}
                            <span className="text-green-600 underline">
                                browse
                            </span>
                        </p>
                        <p className="text-xs text-gray-400 mt-0.5">
                            JPG, PNG, WebP up to 10MB
                        </p>
                    </div>
                </div>
            )}

            {error && (
                <p className="text-xs text-red-500 mt-2">{error}</p>
            )}

            <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleFileChange}
                className="hidden"
            />
        </div>
    );
}
