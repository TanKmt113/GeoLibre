import { useImportStore } from "@survey/core";
import { useTranslation } from "react-i18next";
import { createPortal } from "react-dom";

export function ImportStatusOverlay() {
  const { t } = useTranslation();
  const isImporting = useImportStore((s) => s.isImporting);
  const fileName = useImportStore((s) => s.importingFileName);

  if (!isImporting) return null;

  return createPortal(
    <div
      className="pointer-events-none fixed inset-0 z-[60] flex items-center justify-center bg-black/20"
      data-testid="import-loading-overlay"
    >
      <div className="rounded-lg border border-[var(--survey-border)] bg-[var(--survey-surface)] px-6 py-4 shadow-lg">
        <p className="text-sm font-medium">{t("import.loading", "Reading file…")}</p>
        {fileName && (
          <p className="mt-1 text-xs text-[var(--survey-text-muted)]">{fileName}</p>
        )}
      </div>
    </div>,
    document.body,
  );
}
