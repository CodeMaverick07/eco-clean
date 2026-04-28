import { HTMLAttributes } from "react";

type BadgeVariant = "green" | "blue" | "amber" | "red" | "gray" | "indigo";

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
    variant?: BadgeVariant;
    dot?: boolean;
}

const styles: Record<BadgeVariant, string> = {
    green: "bg-green-100 text-green-700",
    blue: "bg-blue-100 text-blue-700",
    amber: "bg-amber-100 text-amber-700",
    red: "bg-red-100 text-red-700",
    gray: "bg-gray-100 text-gray-600",
    indigo: "bg-indigo-100 text-indigo-700",
};

export default function Badge({
    variant = "green",
    dot = false,
    className = "",
    children,
    ...props
}: BadgeProps) {
    return (
        <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${styles[variant]} ${className}`}
            {...props}
        >
            {dot && (
                <span className="w-1.5 h-1.5 rounded-full bg-current" />
            )}
            {children}
        </span>
    );
}
