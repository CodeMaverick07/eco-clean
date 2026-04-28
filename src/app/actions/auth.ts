"use server";

import { signIn } from "@/lib/auth";
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { AuthError } from "next-auth";
import { Role } from "@prisma/client";

export async function register(formData: FormData) {
    const name = formData.get("name") as string;
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;
    const role = formData.get("role") as Role; // "VOLUNTEER" or "ORGANIZER"

    if (!name || !email || !password || !role) {
        return { error: "Please fill in all fields" };
    }

    try {
        const existingUser = await prisma.user.findUnique({
            where: { email },
        });

        if (existingUser) {
            return { error: "User already exists" };
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await prisma.user.create({
            data: {
                name,
                email,
                password: hashedPassword,
                role,
            },
        });

        // If the user is an organizer, initialize their profile
        if (role === Role.ORGANIZER) {
            await prisma.organizerProfile.create({
                data: {
                    userId: user.id
                }
            })
        }

        return { success: "User created successfully" };
    } catch (error) {
        console.error("Registration error:", error);
        return { error: "Something went wrong" };
    }
}

export async function loginWithCredentials(formData: FormData) {
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;

    try {
        await signIn("credentials", {
            email,
            password,
            redirectTo: "/dashboard",
        });
    } catch (error) {
        if (error instanceof AuthError) {
            switch (error.type) {
                case "CredentialsSignin":
                    return { error: "Invalid credentials" };
                default:
                    return { error: "Something went wrong" };
            }
        }
        throw error;
    }
}
