export default function LeaderboardLoading() {
    return (
        <div className="min-h-screen bg-gray-50 py-10">
            <div className="container mx-auto max-w-4xl px-4 lg:px-8 animate-pulse">
                <div className="h-8 w-44 bg-gray-200 rounded-lg mb-2" />
                <div className="h-4 w-60 bg-gray-100 rounded mb-8" />

                {/* Podium */}
                <div className="flex justify-center gap-6 mb-10">
                    {[160, 192, 160].map((h, i) => (
                        <div key={i} className="flex flex-col items-center gap-3">
                            <div className="h-14 w-14 bg-gray-200 rounded-full" />
                            <div className={`w-24 bg-gray-200 rounded-t-xl`} style={{ height: h }} />
                        </div>
                    ))}
                </div>

                {/* Table */}
                <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
                    {Array.from({ length: 8 }).map((_, i) => (
                        <div key={i} className="flex items-center gap-4 px-5 py-4 border-b border-gray-50">
                            <div className="h-5 w-5 bg-gray-100 rounded" />
                            <div className="h-9 w-9 bg-gray-100 rounded-full" />
                            <div className="flex-1 h-4 bg-gray-100 rounded" />
                            <div className="h-4 w-16 bg-gray-100 rounded" />
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
