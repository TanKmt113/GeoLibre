import { useImport } from "@/modules/import/use-import";
import { useImportStore } from "@survey/core";
import { useTranslation } from "react-i18next";

export function DropZone({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  const { onFiles, setDropTargetActive } = useImport();
  const isDropTargetActive = useImportStore((s) => s.isDropTargetActive);

  return (
    <div
      className="relative h-full w-full"
      onDragOver={(e) => {
        e.preventDefault();
        setDropTargetActive(true);
      }}
      onDragLeave={() => setDropTargetActive(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDropTargetActive(false);
        if (e.dataTransfer.files.length) {
          void onFiles(e.dataTransfer.files);
        }
      }}
    >
      {isDropTargetActive && (
        <div
          className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center border-2 border-dashed border-[var(--survey-primary)] bg-[var(--survey-primary)]/10"
          data-testid="import-drop-overlay"
        >
          <p className="rounded bg-[var(--survey-surface)] px-4 py-2 text-sm font-medium shadow">
            {t("import.dropHint", "Drop GIS files here to import")}
          </p>
        </div>
      )}
      {children}
    </div>
  );
}
