export default function StatsLoading() {
    return (
        <div className="min-h-screen bg-gray-50 py-10">
            <div className="container mx-auto max-w-5xl px-4 lg:px-8 animate-pulse">
                <div className="h-8 w-52 bg-gray-200 rounded-lg mb-2" />
                <div className="h-4 w-72 bg-gray-100 rounded mb-8" />

                {/* Counter cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                    {Array.from({ length: 4 }).map((_, i) => (
                        <div key={i} className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3">
                            <div className="h-4 w-20 bg-gray-100 rounded" />
                            <div className="h-8 w-16 bg-gray-200 rounded" />
                        </div>
                    ))}
                </div>

                {/* Chart placeholder */}
                <div className="bg-white rounded-2xl border border-gray-200 p-6">
                    <div className="h-6 w-40 bg-gray-200 rounded mb-4" />
                    <div className="h-64 bg-gray-100 rounded-xl" />
                </div>
            </div>
        </div>
    );
}
