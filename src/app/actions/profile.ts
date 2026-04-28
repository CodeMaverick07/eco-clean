"use server";

import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function updateProfile(formData: FormData) {
    const session = await auth();
    if (!session?.user) return { error: "Not authenticated" };

    const name = formData.get("name") as string;
    const image = formData.get("image") as string;

    if (!name) return { error: "Name is required" };

    try {
        await prisma.user.update({
            where: { id: session.user.id },
            data: {
                name,
                ...(image && { image }),
            },
        });

        revalidatePath("/dashboard/profile");
        revalidatePath("/profile");
        return { success: "Profile updated successfully" };
    } catch (error) {
        console.error("Profile update error:", error);
        return { error: "Something went wrong" };
    }
}
