interface AvatarProps {
    src?: string | null;
    name?: string | null;
    size?: "sm" | "md" | "lg";
    className?: string;
}

const sizes = {
    sm: "h-8 w-8 text-xs",
    md: "h-10 w-10 text-sm",
    lg: "h-14 w-14 text-lg",
};

export default function Avatar({
    src,
    name,
    size = "md",
    className = "",
}: AvatarProps) {
    const initials = name?.[0]?.toUpperCase() ?? "?";

    if (src) {
        return (
            <img
                src={src}
                alt={name || ""}
                className={`rounded-full object-cover border-2 border-green-200 ${sizes[size]} ${className}`}
            />
        );
    }

    return (
        <div
            className={`rounded-full bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center text-white font-bold ${sizes[size]} ${className}`}
        >
            {initials}
        </div>
    );
}
