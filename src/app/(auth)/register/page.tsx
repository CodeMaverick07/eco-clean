"use client";

import { useTransition, useState } from "react";
import { register } from "@/app/actions/auth";
import Link from "next/link";
import { Github, Mail, User, Lock, Chrome, ArrowRight, Leaf, Shield, Heart } from "lucide-react";
import { signIn } from "next-auth/react";
import { Role } from "@prisma/client";

export default function RegisterPage() {
    const [isPending, startTransition] = useTransition();
    const [role, setRole] = useState<Role>("VOLUNTEER");

    const handleSubmit = (formData: FormData) => {
        // Manually append the role since it's a state variable not in a hidden input
        formData.append("role", role);

        const password = formData.get("password") as string;
        const confirmPassword = formData.get("confirmPassword") as string;

        if (password !== confirmPassword) {
            alert("Passwords do not match");
            return;
        }

        startTransition(async () => {
            const result = await register(formData);
            if (result?.error) {
                alert(result.error);
            } else if (result?.success) {
                alert(result.success);
                window.location.href = "/login";
            }
        });
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-green-50 py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-md w-full space-y-8 bg-white p-10 rounded-2xl shadow-xl border border-green-100">
                <div className="text-center">
                    <div className="flex justify-center mb-4">
                        <div className="bg-green-100 p-3 rounded-full text-green-600">
                            <Leaf size={32} />
                        </div>
                    </div>
                    <h2 className="text-3xl font-extrabold text-gray-900">Join EcoClean</h2>
                    <p className="mt-2 text-sm text-gray-600">
                        Start making a difference today.
                    </p>
                </div>

                <div className="grid grid-cols-2 gap-3 mt-8">
                    <button
                        onClick={() => signIn("google", { callbackUrl: "/dashboard" })}
                        className="flex items-center justify-center gap-2 py-2 px-4 border border-gray-300 rounded-lg shadow-sm bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                    >
                        <Chrome size={18} /> Google
                    </button>
                    <button
                        onClick={() => signIn("github", { callbackUrl: "/dashboard" })}
                        className="flex items-center justify-center gap-2 py-2 px-4 border border-gray-300 rounded-lg shadow-sm bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                    >
                        <Github size={18} /> GitHub
                    </button>
                </div>

                <div className="relative my-6">
                    <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-gray-200"></div>
                    </div>
                    <div className="relative flex justify-center text-sm">
                        <span className="px-2 bg-white text-gray-500">Or sign up with email</span>
                    </div>
                </div>

                <form className="mt-8 space-y-4" action={handleSubmit}>

                    {/* Role Selection */}
                    <div className="grid grid-cols-2 gap-4 mb-6">
                        <div
                            onClick={() => setRole("VOLUNTEER")}
                            className={`cursor-pointer p-4 rounded-xl border-2 flex flex-col items-center gap-2 transition-all ${role === "VOLUNTEER"
                                    ? "border-green-500 bg-green-50 text-green-700"
                                    : "border-gray-200 hover:border-green-200"
                                }`}
                        >
                            <Heart size={24} className={role === "VOLUNTEER" ? "text-green-600" : "text-gray-400"} />
                            <span className="font-medium text-sm">Volunteer</span>
                        </div>
                        <div
                            onClick={() => setRole("ORGANIZER")}
                            className={`cursor-pointer p-4 rounded-xl border-2 flex flex-col items-center gap-2 transition-all ${role === "ORGANIZER"
                                    ? "border-blue-500 bg-blue-50 text-blue-700"
                                    : "border-gray-200 hover:border-blue-200"
                                }`}
                        >
                            <Shield size={24} className={role === "ORGANIZER" ? "text-blue-600" : "text-gray-400"} />
                            <span className="font-medium text-sm">Organizer</span>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div className="relative">
                            <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                            <input
                                id="name"
                                name="name"
                                type="text"
                                required
                                className="appearance-none rounded-lg relative block w-full px-10 py-3 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-green-500 focus:border-green-500 focus:z-10 sm:text-sm"
                                placeholder="Full Name"
                            />
                        </div>
                        <div className="relative">
                            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                            <input
                                id="email-address"
                                name="email"
                                type="email"
                                autoComplete="email"
                                required
                                className="appearance-none rounded-lg relative block w-full px-10 py-3 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-green-500 focus:border-green-500 focus:z-10 sm:text-sm"
                                placeholder="Email address"
                            />
                        </div>
                        <div className="relative">
                            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                            <input
                                id="password"
                                name="password"
                                type="password"
                                required
                                className="appearance-none rounded-lg relative block w-full px-10 py-3 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-green-500 focus:border-green-500 focus:z-10 sm:text-sm"
                                placeholder="Password"
                            />
                        </div>
                        <div className="relative">
                            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                            <input
                                id="confirmPassword"
                                name="confirmPassword"
                                type="password"
                                required
                                className="appearance-none rounded-lg relative block w-full px-10 py-3 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-green-500 focus:border-green-500 focus:z-10 sm:text-sm"
                                placeholder="Confirm Password"
                            />
                        </div>
                    </div>

                    <div>
                        <button
                            type="submit"
                            disabled={isPending}
                            className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-lg text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 transition-all disabled:opacity-50"
                        >
                            {isPending ? "Creating Account..." : "Sign Up"}
                            {!isPending && <ArrowRight className="ml-2" size={18} />}
                        </button>
                    </div>

                    <div className="text-center text-sm">
                        <span className="text-gray-500">Already have an account? </span>
                        <Link href="/login" className="font-medium text-green-600 hover:text-green-500">
                            Sign in
                        </Link>
                    </div>
                </form>
            </div>
        </div>
    );
}
