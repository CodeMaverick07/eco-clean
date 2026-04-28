import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import Sidebar from "@/components/layout/Sidebar";

export default async function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const session = await auth();

    if (!session?.user) {
        redirect("/login");
    }

    const headersList = headers();
    const pathname = (headersList.get("x-invoke-path") || headersList.get("x-matched-path") || "/dashboard");

    return (
        <div className="flex min-h-[calc(100vh-64px)] bg-gray-50">
            <Sidebar
                currentPath={pathname}
                userRole={session.user.role}
                userName={session.user.name}
                userImage={session.user.image}
                userEmail={session.user.email}
            />
            <div className="flex-1 overflow-y-auto">
                <div className="p-6 lg:p-8 max-w-7xl mx-auto">{children}</div>
            </div>
        </div>
    );
}
