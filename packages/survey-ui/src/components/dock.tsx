import clsx from "clsx";
import type { HTMLAttributes, ReactNode } from "react";

export interface DockProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

/** Wrapper for resizable panel groups — styled shell only. */
export function Dock({ children, className, ...props }: DockProps) {
  return (
    <div
      className={clsx(
        "flex h-full w-full flex-col overflow-hidden bg-[var(--survey-bg)]",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function DockPanel({
  className,
  children,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={clsx(
        "h-full min-h-0 overflow-hidden bg-[var(--survey-surface)]",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
