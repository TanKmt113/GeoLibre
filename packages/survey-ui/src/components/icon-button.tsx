import clsx from "clsx";
import type { ButtonHTMLAttributes, ReactNode } from "react";

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  children: ReactNode;
  variant?: "default" | "danger" | "ghost";
  size?: "sm" | "md";
}

export function IconButton({
  label,
  children,
  variant = "default",
  size = "sm",
  className,
  ...props
}: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={clsx(
        "inline-flex shrink-0 items-center justify-center rounded-md border transition-colors",
        "disabled:opacity-40 disabled:pointer-events-none",
        size === "sm" ? "h-6 w-6" : "h-7 w-7",
        variant === "default" &&
          "border-[var(--survey-border)] bg-[var(--survey-surface)] text-[var(--survey-text-muted)] hover:bg-[var(--survey-layer-hover)] hover:text-[var(--survey-text)]",
        variant === "danger" &&
          "border-transparent bg-transparent text-[var(--survey-danger)] hover:bg-[var(--survey-danger-subtle)]",
        variant === "ghost" &&
          "border-transparent bg-transparent text-[var(--survey-text-muted)] hover:bg-[var(--survey-layer-hover)] hover:text-[var(--survey-text)]",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
