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
        "flex h-10 items-center gap-2 border-b border-[var(--survey-border)] bg-[var(--survey-toolbar)] px-2",
        className,
      )}
      {...props}
    >
      <div className="flex items-center gap-1">{left}</div>
      <div className="flex flex-1 items-center justify-center gap-1">{center}</div>
      <div className="flex items-center gap-1">{right}</div>
    </div>
  );
}
