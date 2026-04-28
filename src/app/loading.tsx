export default function Loading() {
    return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
            <div className="flex flex-col items-center gap-4">
                <div className="relative h-12 w-12">
                    <div className="absolute inset-0 rounded-full border-4 border-green-100" />
                    <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-green-500 animate-spin" />
                </div>
                <p className="text-sm text-gray-400 animate-pulse">Loading…</p>
            </div>
        </div>
    );
}
