import clsx from "clsx";
import type { ButtonHTMLAttributes } from "react";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost";
  size?: "sm" | "md";
}

export function Button({
  variant = "secondary",
  size = "md",
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      type="button"
      className={clsx(
        "inline-flex items-center justify-center rounded border font-medium transition-colors",
        "disabled:opacity-50 disabled:pointer-events-none",
        size === "sm" ? "px-2 py-1 text-xs" : "px-3 py-1.5 text-sm",
        variant === "primary" &&
          "border-[var(--survey-primary)] bg-[var(--survey-primary)] text-white hover:bg-[var(--survey-primary-hover)]",
        variant === "secondary" &&
          "border-[var(--survey-border)] bg-[var(--survey-surface)] text-[var(--survey-text)] hover:bg-[var(--survey-panel-header)]",
        variant === "ghost" &&
          "border-transparent bg-transparent text-[var(--survey-text)] hover:bg-[var(--survey-panel-header)]",
        className,
      )}
      {...props}
    />
  );
}
