import { useSurveyServices } from "@/core/providers";
import {
  useDuckdbStore,
  useNotificationStore,
  useProjectStore,
  useSelectionStore,
} from "@survey/core";
import type { ExportFormat } from "@survey/export";
import { ExportNotImplementedError } from "@survey/export";
import { ExportDataUnavailableError } from "@survey/duckdb";
import { Button, Dialog } from "@survey/ui";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

interface ExportWizardProps {
  open: boolean;
  onClose: () => void;
}

export function ExportWizard({ open, onClose }: ExportWizardProps) {
  const { t } = useTranslation();
  const { export: exportEngine } = useSurveyServices();
  const allLayers = useProjectStore((s) => s.layers);
  const layers = useMemo(
    () => allLayers.filter((l) => l.type === "vector"),
    [allLayers],
  );
  const selectedIds = useSelectionStore((s) => s.selectedFeatureIds);
  const addToast = useNotificationStore((s) => s.addToast);

  const formats = useMemo(() => exportEngine.getFormats(), [exportEngine]);

  const [layerId, setLayerId] = useState("");
  const [format, setFormat] = useState<ExportFormat>("geojson");
  const [scope, setScope] = useState<"all" | "filtered" | "selected">("all");
  const [fileName, setFileName] = useState("export");
  const [includeGeometry, setIncludeGeometry] = useState(true);
  const [running, setRunning] = useState(false);

  const selectedFormat = formats.find((f) => f.id === format);
  const hasTable = Boolean(
    layerId && useDuckdbStore.getState().getTableByLayer(layerId),
  );

  const runExport = async () => {
    if (!layerId) return;
    if (selectedFormat && !selectedFormat.implemented) {
      addToast(t("export.notImplemented", "Format not implemented yet"), "warning");
      return;
    }
    setRunning(true);
    try {
      await exportEngine.startExport({
        layerId,
        format,
        scope,
        fileName,
        includeGeometry,
        selectedFeatureIds: scope === "selected" ? selectedIds : undefined,
      });
      addToast(t("export.completed", "Export downloaded"), "success");
      onClose();
    } catch (e) {
      if (e instanceof ExportNotImplementedError) {
        addToast(t("export.notImplemented", "Format not implemented yet"), "warning");
      } else if (e instanceof ExportDataUnavailableError) {
        addToast(
          t(
            "export.noData",
            "Layer data is not loaded. Re-import the source file, then export again.",
          ),
          "warning",
        );
      } else {
        addToast(
          e instanceof Error ? e.message : t("export.failed", "Export failed"),
          "error",
        );
      }
    } finally {
      setRunning(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t("export.wizardTitle", "Export layer")}
      testId="export-wizard-dialog"
    >
      <div className="flex flex-col gap-3 text-sm">
        <label className="flex flex-col gap-1">
          <span>{t("export.layer", "Layer")}</span>
          <select
            className="rounded border px-2 py-1"
            value={layerId}
            onChange={(e) => setLayerId(e.target.value)}
            data-testid="export-layer"
          >
            <option value="">{t("export.pickLayer", "Select layer…")}</option>
            {layers.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span>{t("export.format", "Format")}</span>
          <select
            className="rounded border px-2 py-1"
            value={format}
            onChange={(e) => setFormat(e.target.value as ExportFormat)}
            data-testid="export-format"
          >
            {formats.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
                {!f.implemented ? ` (${t("export.comingSoon", "soon")})` : ""}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span>{t("export.scope", "Scope")}</span>
          <select
            className="rounded border px-2 py-1"
            value={scope}
            onChange={(e) =>
              setScope(e.target.value as "all" | "filtered" | "selected")
            }
            data-testid="export-scope"
          >
            <option value="all">{t("export.scopeAll", "All features")}</option>
            <option value="selected" disabled={selectedIds.length === 0}>
              {t("export.scopeSelected", "Selected ({{count}})", {
                count: selectedIds.length,
              })}
            </option>
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span>{t("export.fileName", "File name")}</span>
          <input
            className="rounded border px-2 py-1"
            value={fileName}
            onChange={(e) => setFileName(e.target.value)}
            data-testid="export-filename"
          />
        </label>

        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={includeGeometry}
            onChange={(e) => setIncludeGeometry(e.target.checked)}
            data-testid="export-include-geometry"
          />
          <span>{t("export.includeGeometry", "Include geometry columns")}</span>
        </label>

        {!hasTable && layerId ? (
          <p className="text-xs text-[var(--survey-muted)]">
            {t("export.noTable", "No attribute table for this layer — export may be empty.")}
          </p>
        ) : null}

        <div className="flex justify-end gap-2 pt-2">
          <Button size="sm" variant="secondary" onClick={onClose}>
            {t("common.cancel", "Cancel")}
          </Button>
          <Button
            size="sm"
            disabled={!layerId || running}
            onClick={() => void runExport()}
            data-testid="export-run"
          >
            {running ? t("export.running", "Exporting…") : t("export.run", "Export")}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
