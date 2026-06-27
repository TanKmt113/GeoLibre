import { Button } from "@survey/ui";
import clsx from "clsx";
import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

export function ToolbarDropdown({
  label,
  testId,
  children,
  variant = "secondary",
}: {
  label: string;
  testId?: string;
  children: ReactNode;
  variant?: "primary" | "secondary" | "ghost";
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (event: MouseEvent) => {
      if (ref.current?.contains(event.target as Node)) return;
      setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative z-[200]">
      <Button
        size="sm"
        variant={variant}
        onClick={() => setOpen((v) => !v)}
        data-testid={testId}
        aria-expanded={open}
        aria-haspopup="menu"
      >
        {label}
        <span className="ml-1 text-[10px] opacity-60" aria-hidden>
          ▾
        </span>
      </Button>
      {open ? (
        <div
          className="survey-toolbar-menu"
          role="menu"
          onClick={() => setOpen(false)}
        >
          {children}
        </div>
      ) : null}
    </div>
  );
}

export function ToolbarMenuItem({
  children,
  onClick,
  testId,
  disabled,
  hint,
  className,
}: {
  children: ReactNode;
  onClick: () => void;
  testId?: string;
  disabled?: boolean;
  hint?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      data-testid={testId}
      className={clsx("survey-toolbar-menu-item", disabled && "opacity-60", className)}
      onClick={onClick}
    >
      <span>{children}</span>
      {hint ? (
        <span className="shrink-0 text-[10px] text-[var(--survey-text-muted)]">
          {hint}
        </span>
      ) : null}
    </button>
  );
}

export function ToolbarMenuDivider() {
  return <div className="my-1 h-px bg-[var(--survey-border-subtle)]" role="separator" />;
}
