export default function EventsLoading() {
    return (
        <div className="min-h-screen bg-gray-50 py-10">
            <div className="container mx-auto max-w-6xl px-4 lg:px-8 animate-pulse">
                {/* Header */}
                <div className="h-8 w-40 bg-gray-200 rounded-lg mb-2" />
                <div className="h-4 w-64 bg-gray-100 rounded mb-8" />

                {/* Search bar */}
                <div className="h-11 bg-white rounded-lg border border-gray-200 mb-6" />

                {/* Tabs */}
                <div className="flex gap-2 mb-6">
                    {Array.from({ length: 4 }).map((_, i) => (
                        <div key={i} className="h-9 w-24 bg-gray-200 rounded-lg" />
                    ))}
                </div>

                {/* Event cards grid */}
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <div key={i} className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
                            <div className="h-44 bg-gray-200" />
                            <div className="p-5 space-y-3">
                                <div className="h-5 w-3/4 bg-gray-200 rounded" />
                                <div className="h-3 w-1/2 bg-gray-100 rounded" />
                                <div className="h-3 w-2/3 bg-gray-100 rounded" />
                                <div className="flex gap-3 pt-2">
                                    <div className="h-6 w-16 bg-gray-100 rounded-full" />
                                    <div className="h-6 w-16 bg-gray-100 rounded-full" />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
