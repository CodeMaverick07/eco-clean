export default function TrainingLoading() {
    return (
        <div className="min-h-screen bg-gray-50 py-10">
            <div className="container mx-auto max-w-4xl px-4 lg:px-8 animate-pulse">
                <div className="h-8 w-56 bg-gray-200 rounded-lg mb-2" />
                <div className="h-4 w-80 bg-gray-100 rounded mb-8" />
                <div className="flex gap-2 mb-6">
                    {Array.from({ length: 4 }).map((_, i) => (
                        <div key={i} className="h-10 w-28 bg-gray-200 rounded-lg" />
                    ))}
                </div>
                <div className="bg-white rounded-2xl border border-gray-200 p-8 space-y-4">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <div key={i} className="h-4 bg-gray-100 rounded" style={{ width: `${90 - i * 8}%` }} />
                    ))}
                </div>
            </div>
        </div>
    );
}
