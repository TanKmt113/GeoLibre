import clsx from "clsx";
import type { HTMLAttributes, ReactNode } from "react";
import { createPortal } from "react-dom";

export interface DialogProps {
  open: boolean;
  title: string;
  children: ReactNode;
  onClose: () => void;
  footer?: ReactNode;
  testId?: string;
  wide?: boolean;
  /** When true, map stays clickable (measure / pick-on-map tools). */
  mapMode?: boolean;
}

export function Dialog({
  open,
  title,
  children,
  onClose,
  footer,
  testId,
  wide,
  mapMode,
}: DialogProps) {
  if (!open) return null;
  return createPortal(
    <div
      className={clsx(
        "survey-dialog-backdrop",
        mapMode && "survey-dialog-backdrop--map-mode",
      )}
      onClick={mapMode ? undefined : onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal={mapMode ? undefined : true}
        aria-labelledby="survey-dialog-title"
        data-testid={testId}
        className={clsx("survey-dialog-panel", wide && "survey-dialog-panel--wide")}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="survey-dialog-header">
          <h2 id="survey-dialog-title" className="survey-dialog-title">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="survey-dialog-close"
            aria-label="Close"
          >
            ✕
          </button>
        </div>
        <div className="survey-dialog-body">{children}</div>
        {footer && <div className="survey-dialog-footer">{footer}</div>}
      </div>
    </div>,
    document.body,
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
