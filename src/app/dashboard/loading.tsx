export default function DashboardLoading() {
    return (
        <div className="flex-1 p-6 lg:p-8 space-y-6 animate-pulse">
            {/* Header skeleton */}
            <div className="h-8 w-48 bg-gray-200 rounded-lg" />
            <div className="h-4 w-72 bg-gray-100 rounded" />

            {/* Stats grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3">
                        <div className="h-4 w-20 bg-gray-100 rounded" />
                        <div className="h-8 w-16 bg-gray-200 rounded" />
                    </div>
                ))}
            </div>

            {/* Content skeleton */}
            <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
                <div className="h-6 w-36 bg-gray-200 rounded" />
                {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="flex items-center gap-4">
                        <div className="h-10 w-10 bg-gray-100 rounded-full" />
                        <div className="flex-1 space-y-2">
                            <div className="h-4 w-3/4 bg-gray-100 rounded" />
                            <div className="h-3 w-1/2 bg-gray-50 rounded" />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
