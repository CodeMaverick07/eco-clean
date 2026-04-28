"use client";

import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Camera, CheckCircle, Loader2, Upload } from "lucide-react";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import QRCode from "qrcode";

type GalleryImage = {
    id: string;
    imageUrl: string;
    type: "BEFORE" | "AFTER" | "DURING";
    isApproved: boolean;
    caption: string | null;
};

export default function OngoingContributionPanel({
    eventId,
    eventTitle,
    eventDate,
    eventLocation,
    volunteerName,
    initialImages,
}: {
    eventId: string;
    eventTitle: string;
    eventDate: string;
    eventLocation: string;
    volunteerName: string;
    initialImages: GalleryImage[];
}) {
    const [images, setImages] = useState<GalleryImage[]>(initialImages);
    const [beforePreview, setBeforePreview] = useState("");
    const [afterPreview, setAfterPreview] = useState("");
    const [beforeUploading, setBeforeUploading] = useState(false);
    const [afterUploading, setAfterUploading] = useState(false);
    const [verifying, setVerifying] = useState(false);
    const [impactScore, setImpactScore] = useState<number | null>(null);

    const beforeImages = useMemo(() => images.filter((i) => i.type === "BEFORE"), [images]);
    const afterImages = useMemo(() => images.filter((i) => i.type === "AFTER"), [images]);

    async function fileToBase64(file: File) {
        return await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }

    async function uploadImage(type: "BEFORE" | "AFTER") {
        const preview = type === "BEFORE" ? beforePreview : afterPreview;
        if (!preview) {
            toast.error(`Select a ${type.toLowerCase()} image first`);
            return;
        }
        if (type === "BEFORE") setBeforeUploading(true);
        if (type === "AFTER") setAfterUploading(true);
        try {
            const res = await fetch("/api/gallery/upload", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    eventId,
                    type,
                    imageUrl: preview,
                    caption: `${type} upload`,
                }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Upload failed");
            setImages((prev) => [data.photo, ...prev]);
            toast.success("Image uploaded successfully. Pending verification.");
        } catch (error: any) {
            toast.error(error?.message || "Failed to upload image");
        } finally {
            if (type === "BEFORE") setBeforeUploading(false);
            if (type === "AFTER") setAfterUploading(false);
        }
    }

    async function generateCertificatePdf(params: {
        certificateId: string;
        impactScore: number;
        estimatedWasteKg: number;
    }) {
        const qrUrl = await QRCode.toDataURL(
            `${window.location.origin}/verify-certificate/${params.certificateId}`
        );

        const root = document.createElement("div");
        root.style.position = "fixed";
        root.style.left = "-99999px";
        root.style.top = "0";
        root.style.width = "900px";
        root.style.background = "#ffffff";
        root.style.padding = "24px";
        root.innerHTML = `
            <div style="font-family:Arial,sans-serif;border:2px solid #16a34a;border-radius:12px;padding:20px;">
              <h1 style="margin:0;color:#065f46;">EcoClean Impact Report Certificate</h1>
              <p style="margin:8px 0 0;color:#4b5563;">This report has been AI-verified by EcoClean</p>
              <hr style="margin:16px 0;border:0;border-top:1px solid #d1d5db;" />
              <p><strong>Volunteer:</strong> ${volunteerName}</p>
              <p><strong>Event:</strong> ${eventTitle}</p>
              <p><strong>Date:</strong> ${new Date(eventDate).toLocaleString()}</p>
              <p><strong>Location:</strong> ${eventLocation}</p>
              <div style="display:flex;gap:12px;margin-top:12px;">
                <div style="flex:1;">
                  <p style="font-weight:600">Before</p>
                  <img src="${beforeImages[0]?.imageUrl || ""}" style="width:100%;height:220px;object-fit:cover;border-radius:8px;border:1px solid #e5e7eb;" />
                </div>
                <div style="flex:1;">
                  <p style="font-weight:600">After</p>
                  <img src="${afterImages[0]?.imageUrl || ""}" style="width:100%;height:220px;object-fit:cover;border-radius:8px;border:1px solid #e5e7eb;" />
                </div>
              </div>
              <div style="margin-top:12px;display:flex;justify-content:space-between;align-items:center;">
                <div>
                  <p><strong>Waste collected:</strong> ${params.estimatedWasteKg.toFixed(1)} kg</p>
                  <p><strong>Impact Score:</strong> ${params.impactScore}</p>
                  <p><strong>Certificate ID:</strong> ${params.certificateId}</p>
                </div>
                <img src="${qrUrl}" style="width:110px;height:110px;" />
              </div>
            </div>
        `;
        document.body.appendChild(root);
        const canvas = await html2canvas(root, { backgroundColor: "#ffffff", scale: 2 });
        document.body.removeChild(root);

        const imgData = canvas.toDataURL("image/png");
        const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
        const width = 190;
        const height = (canvas.height * width) / canvas.width;
        pdf.addImage(imgData, "PNG", 10, 10, width, height);
        pdf.save(`ecoclean-cert-${params.certificateId}.pdf`);
    }

    async function verifyAndGenerateReport() {
        if (!beforeImages.length || !afterImages.length) {
            toast.error("Upload both before and after images first.");
            return;
        }
        setVerifying(true);
        try {
            const res = await fetch("/api/contributions/verify", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    beforeImageUrl: beforeImages[0].imageUrl,
                    afterImageUrl: afterImages[0].imageUrl,
                    eventId,
                }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.reason || data.error || "Verification failed");

            setImpactScore(data.impactScore);
            await generateCertificatePdf({
                certificateId: data.certificateId,
                impactScore: data.impactScore,
                estimatedWasteKg: data.estimatedWasteKg,
            });
            toast.success(`🎉 ${data.pointsAwarded} points awarded!`);
        } catch (error: any) {
            toast.error(error?.message || "Verification failed");
        } finally {
            setVerifying(false);
        }
    }

    return (
        <div className="mt-4 p-4 rounded-xl border border-amber-200 bg-amber-50/40">
            <h4 className="text-sm font-semibold text-gray-900 mb-3">
                Ongoing Contribution Upload
            </h4>
            <div className="grid md:grid-cols-2 gap-4">
                <UploadColumn
                    title="📷 Before"
                    preview={beforePreview}
                    loading={beforeUploading}
                    images={beforeImages}
                    onSelect={async (file) => setBeforePreview(await fileToBase64(file))}
                    onUpload={() => uploadImage("BEFORE")}
                />
                <UploadColumn
                    title="📸 After"
                    preview={afterPreview}
                    loading={afterUploading}
                    images={afterImages}
                    onSelect={async (file) => setAfterPreview(await fileToBase64(file))}
                    onUpload={() => uploadImage("AFTER")}
                />
            </div>

            {beforeImages.length > 0 && afterImages.length > 0 && (
                <div className="mt-4">
                    <button
                        onClick={verifyAndGenerateReport}
                        disabled={verifying}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-green-600 text-white text-sm font-medium hover:bg-green-700 disabled:opacity-60"
                    >
                        {verifying ? (
                            <>
                                <Loader2 size={14} className="animate-spin" />
                                🔍 AI is verifying your contribution…
                            </>
                        ) : (
                            <>✅ Verify & Generate Report</>
                        )}
                    </button>
                    {impactScore !== null && (
                        <p className="text-sm text-green-700 font-medium mt-2">
                            Impact score: {impactScore}
                        </p>
                    )}
                </div>
            )}
        </div>
    );
}

function UploadColumn({
    title,
    preview,
    loading,
    images,
    onSelect,
    onUpload,
}: {
    title: string;
    preview: string;
    loading: boolean;
    images: GalleryImage[];
    onSelect: (file: File) => void;
    onUpload: () => void;
}) {
    return (
        <div className="bg-white rounded-lg border border-gray-200 p-3">
            <p className="text-sm font-medium text-gray-800 mb-2">{title}</p>
            <label className="inline-flex items-center gap-1.5 text-xs text-gray-600 cursor-pointer">
                <Camera size={13} />
                Choose image
                <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) onSelect(file);
                    }}
                />
            </label>
            {preview && (
                <img src={preview} alt={title} className="mt-2 h-28 w-full object-cover rounded-lg border border-gray-100" />
            )}
            <button
                onClick={onUpload}
                disabled={!preview || loading}
                className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700 disabled:opacity-60"
            >
                {loading ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
                Upload
            </button>
            {images.length > 0 && (
                <div className="mt-3 space-y-2">
                    {images.slice(0, 3).map((img) => (
                        <div key={img.id} className="flex items-center gap-2">
                            <img src={img.imageUrl} className="h-10 w-10 rounded object-cover border border-gray-100" />
                            <span className={`text-[11px] px-2 py-0.5 rounded-full ${img.isApproved ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"}`}>
                                {img.isApproved ? (
                                    <span className="inline-flex items-center gap-1">
                                        <CheckCircle size={10} /> Approved
                                    </span>
                                ) : (
                                    "Pending Approval"
                                )}
                            </span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

