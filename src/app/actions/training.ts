"use server";

import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { logPoints } from "@/lib/gamification";
import { revalidatePath } from "next/cache";

export async function completeTraining() {
    const session = await auth();
    if (!session?.user?.id) return { error: "Not authenticated" };

    const user = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { trainingCompleted: true },
    });

    if (!user) return { error: "User not found" };
    if (user.trainingCompleted) return { error: "Training already completed" };

    const TRAINING_BONUS = 20;

    await prisma.$transaction([
        prisma.user.update({
            where: { id: session.user.id },
            data: {
                trainingCompleted: true,
                points: { increment: TRAINING_BONUS },
            },
        }),
        prisma.pointsLog.create({
            data: {
                userId: session.user.id,
                points: TRAINING_BONUS,
                reason: "Training & Safety module completed",
            },
        }),
    ]);

    revalidatePath("/training");
    revalidatePath("/dashboard");

    return { success: `Training complete! You earned ${TRAINING_BONUS} bonus points 🎉` };
}
