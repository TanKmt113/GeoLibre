import { CsvOptionsPanel } from "@/modules/import/csv-options-panel";
import { ExcelSheetPanel } from "@/modules/import/excel-sheet-panel";
import { ImportPreviewMap } from "@/modules/import/import-preview-map";
import { useImport } from "@/modules/import/use-import";
import { Button, Dialog } from "@survey/ui";
import { useTranslation } from "react-i18next";

export function ImportPreviewDialog() {
  const { t } = useTranslation();
  const { activePreview, confirm, cancel, updateOptions, isPreviewRefreshing } = useImport();

  if (!activePreview) return null;

  const { validation, fileName, fileSize, featureCount, geometryType, formatId, bounds, sampleFeatures } =
    activePreview;
  const hasOptions = formatId === "csv" || formatId === "excel";
  const showMap = Boolean(bounds && sampleFeatures?.length);

  return (
    <Dialog
      open
      wide={hasOptions}
      testId="import-preview-dialog"
      onClose={cancel}
      title={t("import.preview.title", "Import preview")}
      footer={
        <>
          <Button className="survey-btn--lg" onClick={cancel}>
            {t("common.cancel")}
          </Button>
          <Button
            className="survey-btn--lg"
            variant="primary"
            disabled={!validation.valid}
            onClick={confirm}
            data-testid="import-confirm-btn"
          >
            {t("import.confirm", "Import")}
          </Button>
        </>
      }
    >
      <dl className="survey-preview-grid">
        <dt>{t("import.preview.file", "File")}</dt>
        <dd>{fileName}</dd>
        <dt>{t("import.preview.size", "Size")}</dt>
        <dd>{(fileSize / 1024).toFixed(1)} KB</dd>
        <dt>{t("import.preview.features", "Features")}</dt>
        <dd>{featureCount ?? "—"}</dd>
        <dt>{t("import.preview.geometry", "Geometry")}</dt>
        <dd>{geometryType ?? "—"}</dd>
      </dl>
      {showMap && (
        <ImportPreviewMap features={sampleFeatures} bounds={bounds} />
      )}
      {validation.errors.map((err, i) => (
        <p key={`e-${i}`} className="mt-3 text-sm text-red-600">
          {err.message}
        </p>
      ))}
        {validation.warnings.map((warn, i) => (
          <p key={`w-${i}`} className="mt-2 text-sm text-amber-600">
            {warn.message}
          </p>
        ))}
        {activePreview.crsDetection ? (
          <p className="mt-2 text-sm text-[var(--survey-muted)]" data-testid="import-crs-detection">
            CRS: {activePreview.crsDetection.label} (
            {Math.round(activePreview.crsDetection.confidence * 100)}%
            {activePreview.crsDetection.requiresWizard ? ", confirm after import" : ""})
          </p>
        ) : null}
      {formatId === "csv" && (
        <div className="mt-4 border-t border-[var(--survey-border)] pt-4">
          {isPreviewRefreshing ? (
            <p className="mb-2 text-sm text-[var(--survey-muted)]" data-testid="import-preview-refreshing">
              {t("import.previewRefreshing", "Updating preview…")}
            </p>
          ) : null}
          <CsvOptionsPanel preview={activePreview} onChange={updateOptions} />
        </div>
      )}
      {formatId === "excel" && (
        <div className="mt-4 border-t border-[var(--survey-border)] pt-4">
          <ExcelSheetPanel
            preview={activePreview}
            sheetNames={
              activePreview.excelSheetNames ?? [
                activePreview.userOptions.sheetName ?? "Sheet1",
              ]
            }
            onChange={updateOptions}
          />
        </div>
      )}
    </Dialog>
  );
}
