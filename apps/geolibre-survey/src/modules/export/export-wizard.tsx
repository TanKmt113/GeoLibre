import { useSurveyServices } from "@/core/providers";
import {
  useDuckdbStore,
  useMeasurementStore,
  useNotificationStore,
  useProjectStore,
  useSelectionStore,
} from "@survey/core";
import type { ExportFormat } from "@survey/export";
import type { Export3DFormat } from "@survey/export";
import { ExportNotImplementedError, LasExportNotAvailableError } from "@survey/export";
import { ExportDataUnavailableError } from "@survey/duckdb";
import { Button, Dialog } from "@survey/ui";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

interface ExportWizardProps {
  open: boolean;
  onClose: () => void;
}

const PROFILE_FORMATS: Export3DFormat[] = [
  "profile-csv",
  "profile-pdf",
  "crosssection-csv",
  "crosssection-pdf",
];

export function ExportWizard({ open, onClose }: ExportWizardProps) {
  const { t } = useTranslation();
  const { export: exportEngine, export3d: export3dEngine } = useSurveyServices();
  const allLayers = useProjectStore((s) => s.layers);
  const layers = useMemo(
    () => allLayers.filter((l) => l.type === "vector"),
    [allLayers],
  );
  const terrainLayers = useMemo(
    () => allLayers.filter((l) => l.type === "terrain"),
    [allLayers],
  );
  const measurements = useMeasurementStore((s) => s.measurements);
  const selectedIds = useSelectionStore((s) => s.selectedFeatureIds);
  const addToast = useNotificationStore((s) => s.addToast);

  const vectorFormats = useMemo(() => exportEngine.getFormats(), [exportEngine]);
  const formats3d = useMemo(() => export3dEngine.getFormats(), [export3dEngine]);

  const [mode, setMode] = useState<"vector" | "3d">("vector");
  const [layerId, setLayerId] = useState("");
  const [format, setFormat] = useState<ExportFormat>("geojson");
  const [format3d, setFormat3d] = useState<Export3DFormat>("viewport-png");
  const [measurementId, setMeasurementId] = useState("");
  const [scope, setScope] = useState<"all" | "filtered" | "selected">("all");
  const [fileName, setFileName] = useState("export");
  const [includeGeometry, setIncludeGeometry] = useState(true);
  const [running, setRunning] = useState(false);

  const selectedFormat = vectorFormats.find((f) => f.id === format);
  const selected3d = formats3d.find((f) => f.id === format3d);
  const hasTable = Boolean(
    layerId && useDuckdbStore.getState().getTableByLayer(layerId),
  );
  const needsTerrainLayer = format3d === "geotiff";
  const needsMeasurement = PROFILE_FORMATS.includes(format3d);

  const runVectorExport = async () => {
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

  const run3dExport = async () => {
    if (selected3d && !selected3d.implemented) {
      addToast(t("export.notImplemented", "Format not implemented yet"), "warning");
      return;
    }
    if (needsTerrainLayer && !layerId) return;
    if (needsMeasurement && !measurementId) return;

    setRunning(true);
    try {
      await export3dEngine.runDeliverable({
        format: format3d,
        layerId: needsTerrainLayer ? layerId : undefined,
        measurementId: needsMeasurement ? measurementId : undefined,
        fileName,
      });
      addToast(t("export3d.completed", "3D export downloaded"), "success");
      onClose();
    } catch (e) {
      if (e instanceof LasExportNotAvailableError) {
        addToast(e.message, "warning");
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

  const runExport = () => {
    if (mode === "vector") return void runVectorExport();
    return void run3dExport();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t("export.wizardTitle", "Export layer")}
      testId="export-wizard-dialog"
    >
      <div className="flex flex-col gap-3 text-sm">
        <div className="flex gap-2">
          <Button
            size="sm"
            variant={mode === "vector" ? "primary" : "secondary"}
            onClick={() => setMode("vector")}
            data-testid="export-mode-vector"
          >
            {t("export.mode.vector", "Vector")}
          </Button>
          <Button
            size="sm"
            variant={mode === "3d" ? "primary" : "secondary"}
            onClick={() => setMode("3d")}
            data-testid="export-mode-3d"
          >
            {t("export.mode.3d", "3D / raster")}
          </Button>
        </div>

        {mode === "vector" ? (
          <>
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
                {vectorFormats.map((f) => (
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
                {t(
                  "export.noTable",
                  "No attribute table for this layer — export may be empty.",
                )}
              </p>
            ) : null}
          </>
        ) : (
          <>
            <label className="flex flex-col gap-1">
              <span>{t("export3d.format", "Deliverable")}</span>
              <select
                className="rounded border px-2 py-1"
                value={format3d}
                onChange={(e) => setFormat3d(e.target.value as Export3DFormat)}
                data-testid="export-3d-format"
              >
                {formats3d.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                    {!f.implemented ? ` (${t("export.comingSoon", "soon")})` : ""}
                  </option>
                ))}
              </select>
            </label>

            {needsTerrainLayer ? (
              <label className="flex flex-col gap-1">
                <span>{t("export3d.terrainLayer", "Terrain layer")}</span>
                <select
                  className="rounded border px-2 py-1"
                  value={layerId}
                  onChange={(e) => setLayerId(e.target.value)}
                  data-testid="export-3d-layer"
                >
                  <option value="">{t("export.pickLayer", "Select layer…")}</option>
                  {terrainLayers.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}

            {needsMeasurement ? (
              <label className="flex flex-col gap-1">
                <span>{t("export3d.measurement", "Measurement")}</span>
                <select
                  className="rounded border px-2 py-1"
                  value={measurementId}
                  onChange={(e) => setMeasurementId(e.target.value)}
                  data-testid="export-3d-measurement"
                >
                  <option value="">{t("export3d.pickMeasurement", "Select…")}</option>
                  {measurements.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.type} · {new Date(m.timestamp).toLocaleTimeString()}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
          </>
        )}

        <label className="flex flex-col gap-1">
          <span>{t("export.fileName", "File name")}</span>
          <input
            className="rounded border px-2 py-1"
            value={fileName}
            onChange={(e) => setFileName(e.target.value)}
            data-testid="export-filename"
          />
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <Button size="sm" variant="secondary" onClick={onClose}>
            {t("common.cancel", "Cancel")}
          </Button>
          <Button
            size="sm"
            disabled={
              running ||
              (mode === "vector"
                ? !layerId
                : (needsTerrainLayer && !layerId) ||
                  (needsMeasurement && !measurementId))
            }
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
