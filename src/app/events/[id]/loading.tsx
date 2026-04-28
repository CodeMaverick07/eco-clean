export default function EventDetailLoading() {
    return (
        <div className="min-h-screen bg-gray-50 py-10">
            <div className="container mx-auto max-w-5xl px-4 lg:px-8 animate-pulse">
                <div className="h-5 w-24 bg-gray-200 rounded mb-6" />
                <div className="grid lg:grid-cols-5 gap-8">
                    {/* Main */}
                    <div className="lg:col-span-3 space-y-6">
                        <div className="h-72 bg-gray-200 rounded-2xl" />
                        <div className="h-8 w-3/4 bg-gray-200 rounded" />
                        <div className="h-4 w-1/2 bg-gray-100 rounded" />
                        <div className="space-y-2">
                            <div className="h-3 w-full bg-gray-100 rounded" />
                            <div className="h-3 w-5/6 bg-gray-100 rounded" />
                            <div className="h-3 w-4/6 bg-gray-100 rounded" />
                        </div>
                    </div>
                    {/* Sidebar */}
                    <div className="lg:col-span-2 space-y-6">
                        <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
                            <div className="h-5 w-28 bg-gray-200 rounded" />
                            <div className="h-9 w-full bg-gray-200 rounded-lg" />
                            <div className="space-y-3">
                                {Array.from({ length: 4 }).map((_, i) => (
                                    <div key={i} className="flex items-center gap-3">
                                        <div className="h-4 w-4 bg-gray-100 rounded" />
                                        <div className="h-4 w-32 bg-gray-100 rounded" />
                                    </div>
                                ))}
                            </div>
                        </div>
                        <div className="h-48 bg-gray-200 rounded-2xl" />
                    </div>
                </div>
            </div>
        </div>
    );
}
