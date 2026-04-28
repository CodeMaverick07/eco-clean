"use client";

import { useTransition, useState } from "react";
import { updateProfile } from "@/app/actions/profile";
import { User, Save, Loader2 } from "lucide-react";
import ImageUpload from "@/components/ui/ImageUpload";

interface ProfileFormProps {
    user: {
        name: string | null;
        email: string | null;
        image: string | null;
    };
}

export default function ProfileForm({ user }: ProfileFormProps) {
    const [isPending, startTransition] = useTransition();
    const [imageUrl, setImageUrl] = useState(user.image || "");

    const handleSubmit = (formData: FormData) => {
        formData.set("image", imageUrl);

        startTransition(async () => {
            const result = await updateProfile(formData);
            if (result?.error) {
                alert(result.error);
            } else if (result?.success) {
                alert(result.success);
            }
        });
    };

    return (
        <form action={handleSubmit} className="space-y-5">
            <div className="flex items-start gap-6">
                {/* Avatar upload */}
                <ImageUpload
                    currentImage={user.image}
                    onUpload={(url) => setImageUrl(url)}
                    shape="rounded"
                />

                <div className="flex-1">
                    <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1.5">
                        Profile Photo
                    </label>
                    <p className="text-sm text-gray-400">
                        Upload a photo or drag and drop. JPG, PNG up to 10MB.
                    </p>
                </div>
            </div>

            <div>
                <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1.5">
                    Name
                </label>
                <input
                    name="name"
                    type="text"
                    required
                    defaultValue={user.name || ""}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
                />
            </div>

            <div>
                <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1.5">
                    Email
                </label>
                <input
                    type="email"
                    disabled
                    value={user.email || ""}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm bg-gray-50 text-gray-500 cursor-not-allowed"
                />
                <p className="text-xs text-gray-400 mt-1">Email cannot be changed.</p>
            </div>

            <button
                type="submit"
                disabled={isPending}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 transition-all disabled:opacity-50"
            >
                {isPending ? (
                    <Loader2 size={16} className="animate-spin" />
                ) : (
                    <Save size={16} />
                )}
                {isPending ? "Saving..." : "Save Changes"}
            </button>
        </form>
    );
}
