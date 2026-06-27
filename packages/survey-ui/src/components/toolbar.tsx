import clsx from "clsx";
import type { HTMLAttributes, ReactNode } from "react";

export interface ToolbarProps extends HTMLAttributes<HTMLDivElement> {
  left?: ReactNode;
  center?: ReactNode;
  right?: ReactNode;
}

export function Toolbar({ left, center, right, className, ...props }: ToolbarProps) {
  return (
    <div
      className={clsx(
        "relative z-30 flex h-11 shrink-0 items-center gap-1 border-b border-[var(--survey-border)] bg-[var(--survey-toolbar)] px-3 shadow-sm",
        className,
      )}
      {...props}
    >
      <div className="flex min-w-0 items-center gap-1.5">{left}</div>
      <div className="flex min-w-0 flex-1 items-center justify-center gap-2 px-2">{center}</div>
      <div className="flex shrink-0 items-center gap-1">{right}</div>
    </div>
  );
}
