import { useSurveyServices } from "@/core/providers";
import {
  useFeatureStore,
  useProcessingStore,
  useProjectStore,
  useSelectionStore,
} from "@survey/core";
import type { ValidationFinding, ValidationReport } from "@survey/core";
import { Button, Inspector, InspectorSection } from "@survey/ui";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

function collectLayerFeatures(layerId: string) {
  const data = useFeatureStore.getState().getLayerData(layerId);
  if (!data) return [];
  const out = [];
  for (const chunk of data.chunks) out.push(...chunk);
  return out;
}

function severityClass(severity: ValidationFinding["severity"]): string {
  if (severity === "error") return "text-red-600";
  if (severity === "warning") return "text-amber-600";
  return "text-[var(--survey-muted)]";
}

export function ValidationReportPanel() {
  const { t } = useTranslation();
  const { validation } = useSurveyServices();
  const allLayers = useProjectStore((s) => s.layers);
  const layers = useMemo(
    () => allLayers.filter((l) => l.type === "vector"),
    [allLayers],
  );
  const [layerId, setLayerId] = useState("");
  const [running, setRunning] = useState(false);
  const [report, setReport] = useState<ValidationReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  const flashOnMap = useSelectionStore((s) => s.flashFeature);
  const setActiveLayer = useSelectionStore((s) => s.setActiveLayer);

  const storedReport = useProcessingStore((s) =>
    report ? s.validations.get(report.id) : undefined,
  );
  const activeReport = storedReport ?? report;

  const run = async () => {
    if (!layerId) return;
    setRunning(true);
    setError(null);
    setReport(null);
    try {
      const layer = useProjectStore.getState().layers.find((l) => l.id === layerId);
      const meta = (layer?.metadata ?? {}) as Record<string, unknown>;
      const crsAssigned = Boolean(meta.crsAssignment);
      const features = collectLayerFeatures(layerId);
      if (!features.length) {
        setError(t("validation.noFeatures", "No features loaded for this layer"));
        return;
      }
      const result = await validation.validateLayer({
        layerId,
        features,
        crsAssigned,
      });
      setReport(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setRunning(false);
    }
  };

  const jumpToFinding = (finding: ValidationFinding) => {
    if (!finding.featureId || !layerId) return;
    setActiveLayer(layerId);
    flashOnMap(finding.featureId);
  };

  const summary = useMemo(() => {
    if (!activeReport) return null;
    const counts = { error: 0, warning: 0, info: 0 };
    for (const f of activeReport.findings) counts[f.severity]++;
    return counts;
  }, [activeReport]);

  return (
    <Inspector title={t("validation.panelTitle", "Data validation")}>
      <InspectorSection title={t("validation.inputs", "Layer")}>
        <select
          className="survey-select w-full"
          value={layerId}
          onChange={(e) => setLayerId(e.target.value)}
          data-testid="validation-layer"
        >
          <option value="">{t("validation.pickLayer", "Select layer…")}</option>
          {layers.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
        <Button
          size="sm"
          className="mt-2"
          disabled={!layerId || running}
          onClick={() => void run()}
          data-testid="validation-run"
        >
          {running
            ? t("validation.running", "Validating…")
            : t("validation.run", "Run validation")}
        </Button>
        {error ? (
          <p className="mt-2 text-sm text-red-600" data-testid="validation-error">
            {error}
          </p>
        ) : null}
      </InspectorSection>

      {activeReport ? (
        <InspectorSection title={t("validation.report", "Report")}>
          <p className="text-sm text-[var(--survey-muted)]" data-testid="validation-summary">
            {t("validation.scanned", "{{count}} features in {{ms}} ms", {
              count: activeReport.scannedCount,
              ms: activeReport.durationMs ?? 0,
            })}
            {summary
              ? ` — ${summary.error} ${t("validation.errors", "errors")}, ${summary.warning} ${t("validation.warnings", "warnings")}`
              : ""}
          </p>
          {activeReport.findings.length === 0 ? (
            <p className="mt-2 text-sm text-green-700" data-testid="validation-clean">
              {t("validation.clean", "No issues found")}
            </p>
          ) : (
            <ul
              className="mt-2 max-h-64 space-y-1 overflow-auto text-sm"
              data-testid="validation-report"
            >
              {activeReport.findings.map((finding, i) => (
                <li key={`${finding.code}-${finding.featureId ?? i}`}>
                  <button
                    type="button"
                    className={`w-full rounded px-2 py-1 text-left hover:bg-[var(--survey-hover)] ${severityClass(finding.severity)}`}
                    disabled={!finding.featureId}
                    onClick={() => jumpToFinding(finding)}
                    data-testid="validation-finding"
                  >
                    <span className="font-medium">{finding.code}</span>
                    {finding.featureId ? ` · ${finding.featureId}` : ""}
                    <span className="block text-xs opacity-80">{finding.message}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </InspectorSection>
      ) : null}
    </Inspector>
  );
}
