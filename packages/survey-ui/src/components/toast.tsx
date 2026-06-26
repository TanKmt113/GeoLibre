import clsx from "clsx";

type ToastVariant = "info" | "success" | "warning" | "error";

export function Toast({
  message,
  variant = "info",
  onDismiss,
}: {
  message: string;
  variant?: ToastVariant;
  onDismiss?: () => void;
}) {
  return (
    <div
      className={clsx(
        "flex items-center gap-2 rounded border px-3 py-2 text-sm shadow-lg",
        variant === "success" && "border-green-600 bg-green-50 text-green-900",
        variant === "error" && "border-red-600 bg-red-50 text-red-900",
        variant === "warning" && "border-amber-600 bg-amber-50 text-amber-900",
        variant === "info" &&
          "border-[var(--survey-border)] bg-[var(--survey-surface)] text-[var(--survey-text)]",
      )}
    >
      <span className="flex-1">{message}</span>
      {onDismiss && (
        <button type="button" onClick={onDismiss} className="text-xs opacity-70">
          ✕
        </button>
      )}
    </div>
  );
}

export function LoadingOverlay({ message = "Loading…" }: { message?: string }) {
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/20">
      <div className="rounded bg-[var(--survey-surface)] px-4 py-3 text-sm shadow">
        {message}
      </div>
    </div>
  );
}
