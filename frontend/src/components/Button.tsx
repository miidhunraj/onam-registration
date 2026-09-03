import { ButtonHTMLAttributes, forwardRef } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "md" | "lg";
}

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-medium transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed";

const variants: Record<string, string> = {
  primary: "bg-[var(--color-kerala-green)] text-[var(--color-paper)] hover:bg-[var(--color-leaf)]",
  secondary:
    "bg-transparent text-[var(--color-kerala-green)] border border-[var(--color-kerala-green)] hover:bg-[var(--color-kerala-green)]/5",
  ghost: "bg-transparent text-[var(--color-ink)] hover:bg-black/5",
  danger: "bg-[var(--color-areca)] text-white hover:brightness-110",
};

const sizes: Record<string, string> = {
  md: "px-5 py-2.5 text-sm",
  lg: "px-7 py-3.5 text-base",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "primary", size = "md", className = "", ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
