import clsx from "clsx";
import type { HTMLAttributes, ReactNode } from "react";

export interface InspectorProps extends HTMLAttributes<HTMLDivElement> {
  title?: string;
  emptyMessage?: string;
  children?: ReactNode;
}

export function Inspector({
  title = "Properties",
  emptyMessage = "No selection",
  children,
  className,
  ...props
}: InspectorProps) {
  return (
    <div
      className={clsx(
        "flex h-full min-h-0 flex-col bg-[var(--survey-surface)] text-sm text-[var(--survey-text)]",
        className,
      )}
      {...props}
    >
      <div className="border-b border-[var(--survey-border)] bg-[var(--survey-panel-header)] px-3 py-2 text-xs font-semibold uppercase tracking-wide">
        {title}
      </div>
      <div className="flex-1 overflow-auto p-3">
        {children ?? (
          <p className="text-sm text-[var(--survey-text-muted)]">{emptyMessage}</p>
        )}
      </div>
    </div>
  );
}
