import { HTMLAttributes, forwardRef } from "react";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
    hover?: boolean;
    padding?: "none" | "sm" | "md" | "lg";
}

const paddingStyles = {
    none: "",
    sm: "p-4",
    md: "p-6",
    lg: "p-8",
};

const Card = forwardRef<HTMLDivElement, CardProps>(
    ({ hover = false, padding = "md", className = "", children, ...props }, ref) => {
        return (
            <div
                ref={ref}
                className={`bg-white rounded-2xl border border-gray-200 ${paddingStyles[padding]} ${hover ? "hover:shadow-md hover:border-green-200 transition-all cursor-pointer" : ""} ${className}`}
                {...props}
            >
                {children}
            </div>
        );
    }
);

Card.displayName = "Card";
export default Card;
