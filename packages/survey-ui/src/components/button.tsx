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
        "inline-flex items-center justify-center rounded-md border font-medium transition-colors",
        "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--survey-primary)]",
        "disabled:opacity-50 disabled:pointer-events-none",
        size === "sm" ? "px-2.5 py-1 text-xs" : "px-3.5 py-1.5 text-sm",
        variant === "primary" && "survey-btn--primary",
        variant === "secondary" &&
          "border-[var(--survey-border)] bg-[var(--survey-surface)] text-[var(--survey-text)] shadow-sm hover:bg-[var(--survey-layer-hover)]",
        variant === "ghost" &&
          "border-transparent bg-transparent text-[var(--survey-text)] hover:bg-[var(--survey-panel-header)]",
        className,
      )}
      {...props}
    />
  );
}
