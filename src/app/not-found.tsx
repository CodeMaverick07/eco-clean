import Link from "next/link";
import { Leaf, Home, Search } from "lucide-react";

export default function NotFound() {
    return (
        <div className="min-h-[70vh] flex items-center justify-center px-4">
            <div className="text-center max-w-md">
                <div className="mx-auto mb-6 h-20 w-20 rounded-3xl bg-green-50 flex items-center justify-center">
                    <Leaf size={40} className="text-green-500" />
                </div>
                <h1 className="text-6xl font-extrabold text-gray-900 mb-2">404</h1>
                <h2 className="text-xl font-bold text-gray-700 mb-3">Page Not Found</h2>
                <p className="text-sm text-gray-500 mb-8 leading-relaxed">
                    The page you&apos;re looking for doesn&apos;t exist or has been moved.
                    Let&apos;s get you back on track to making an impact!
                </p>
                <div className="flex items-center justify-center gap-3">
                    <Link
                        href="/"
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition-colors shadow-sm"
                    >
                        <Home size={16} /> Go Home
                    </Link>
                    <Link
                        href="/events"
                        className="inline-flex items-center gap-2 px-5 py-2.5 border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors"
                    >
                        <Search size={16} /> Browse Events
                    </Link>
                </div>
            </div>
        </div>
    );
}
