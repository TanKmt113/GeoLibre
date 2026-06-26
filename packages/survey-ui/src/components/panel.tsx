import clsx from "clsx";
import type { HTMLAttributes, ReactNode } from "react";

export interface PanelProps extends HTMLAttributes<HTMLDivElement> {
  title?: string;
  actions?: ReactNode;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

export function Panel({
  title,
  actions,
  collapsed,
  onToggleCollapse,
  className,
  children,
  ...props
}: PanelProps) {
  return (
    <div
      className={clsx(
        "flex h-full flex-col border-[var(--survey-border)] bg-[var(--survey-surface)]",
        className,
      )}
      {...props}
    >
      {title && (
        <div className="flex items-center justify-between border-b border-[var(--survey-border)] bg-[var(--survey-panel-header)] px-3 py-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-[var(--survey-text)]">
            {title}
          </span>
          <div className="flex items-center gap-1">
            {actions}
            {onToggleCollapse && (
              <button
                type="button"
                className="text-xs text-[var(--survey-text-muted)] hover:text-[var(--survey-text)]"
                onClick={onToggleCollapse}
                aria-label={collapsed ? "Expand panel" : "Collapse panel"}
              >
                {collapsed ? "▶" : "▼"}
              </button>
            )}
          </div>
        </div>
      )}
      {!collapsed && (
        <div className="min-h-0 flex-1 overflow-auto">{children}</div>
      )}
    </div>
  );
}
