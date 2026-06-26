import clsx from "clsx";
import type { HTMLAttributes, ReactNode } from "react";

export function ButtonGroup({
  children,
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={clsx(
        "inline-flex overflow-hidden rounded-md border border-[var(--survey-border)] bg-[var(--survey-surface)] shadow-sm",
        className,
      )}
      role="group"
      {...props}
    >
      {children}
    </div>
  );
}

export function ButtonGroupItem({
  active,
  children,
  className,
  ...props
}: HTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      type="button"
      className={clsx(
        "border-r border-[var(--survey-border)] px-2.5 py-1 text-xs font-medium transition-colors last:border-r-0",
        active
          ? "bg-[var(--survey-primary-subtle)] text-[var(--survey-primary)]"
          : "text-[var(--survey-text-muted)] hover:bg-[var(--survey-layer-hover)] hover:text-[var(--survey-text)]",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function ToolbarDivider() {
  return <div className="mx-1 h-5 w-px bg-[var(--survey-border)]" aria-hidden />;
}
