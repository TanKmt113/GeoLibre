import clsx from "clsx";
import type { HTMLAttributes, ReactNode } from "react";

export interface DialogProps {
  open: boolean;
  title: string;
  children: ReactNode;
  onClose: () => void;
  footer?: ReactNode;
}

export function Dialog({ open, title, children, onClose, footer }: DialogProps) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div
        role="dialog"
        aria-modal
        className="w-full max-w-md rounded-lg border border-[var(--survey-border)] bg-[var(--survey-surface)] shadow-lg"
      >
        <div className="flex items-center justify-between border-b border-[var(--survey-border)] px-4 py-3">
          <h2 className="text-sm font-semibold text-[var(--survey-text)]">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-[var(--survey-text-muted)] hover:text-[var(--survey-text)]"
          >
            ✕
          </button>
        </div>
        <div className="p-4">{children}</div>
        {footer && (
          <div className="flex justify-end gap-2 border-t border-[var(--survey-border)] px-4 py-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function ContextMenu({
  x,
  y,
  items,
  onClose,
}: {
  x: number;
  y: number;
  items: { id: string; label: string; onSelect: () => void }[];
  onClose: () => void;
}) {
  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <ul
        className="fixed z-50 min-w-[160px] rounded border border-[var(--survey-border)] bg-[var(--survey-surface)] py-1 shadow-lg"
        style={{ left: x, top: y }}
      >
        {items.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              className="w-full px-3 py-1.5 text-left text-sm hover:bg-[var(--survey-panel-header)]"
              onClick={() => {
                item.onSelect();
                onClose();
              }}
            >
              {item.label}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

export function FloatingWindow({
  title,
  children,
  onClose,
  className,
  ...props
}: HTMLAttributes<HTMLDivElement> & {
  title: string;
  onClose: () => void;
}) {
  return (
    <div
      className={clsx(
        "absolute left-4 top-4 z-30 w-72 rounded border border-[var(--survey-border)] bg-[var(--survey-surface)] shadow-lg",
        className,
      )}
      {...props}
    >
      <div className="flex items-center justify-between border-b border-[var(--survey-border)] px-2 py-1">
        <span className="text-xs font-medium">{title}</span>
        <button type="button" onClick={onClose} className="text-xs">
          ✕
        </button>
      </div>
      <div className="p-2">{children}</div>
    </div>
  );
}
