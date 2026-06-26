import clsx from "clsx";
import type { HTMLAttributes, ReactNode } from "react";

export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[var(--survey-text-muted)]">
      {children}
    </h4>
  );
}

export function FieldRow({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={clsx("grid grid-cols-[88px_1fr] items-center gap-2 py-1", className)}>
      <span className="text-xs text-[var(--survey-text-muted)]">{label}</span>
      <div className="min-w-0 text-sm text-[var(--survey-text)]">{children}</div>
    </div>
  );
}

export function InspectorSection({
  title,
  children,
  className,
}: HTMLAttributes<HTMLDivElement> & { title: string }) {
  return (
    <section className={clsx("border-t border-[var(--survey-border)] pt-3 first:border-t-0 first:pt-0", className)}>
      <SectionTitle>{title}</SectionTitle>
      <div className="space-y-0.5">{children}</div>
    </section>
  );
}
