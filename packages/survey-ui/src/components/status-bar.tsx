import clsx from "clsx";
import type { HTMLAttributes, ReactNode } from "react";

export interface StatusBarProps extends HTMLAttributes<HTMLDivElement> {
  left?: ReactNode;
  center?: ReactNode;
  right?: ReactNode;
}

export function StatusBar({
  left,
  center,
  right,
  className,
  ...props
}: StatusBarProps) {
  return (
    <div
      className={clsx(
        "flex h-7 items-center gap-4 border-t border-[var(--survey-border)] bg-[var(--survey-status)] px-3 text-[11px] text-[var(--survey-text-muted)]",
        className,
      )}
      {...props}
    >
      <div className="min-w-0 flex-1 truncate">{left}</div>
      <div>{center}</div>
      <div className="truncate">{right}</div>
    </div>
  );
}
