import { useSurveyServices } from "@/core/providers";
import {
  useCogoStore,
  useNotificationStore,
  useProcessingStore,
  useProjectStore,
} from "@survey/core";
import type { ReportFormat, ReportType } from "@survey/reports";
import { Button, Dialog, FieldRow, Inspector, InspectorSection } from "@survey/ui";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

const REPORT_TYPES: ReportType[] = [
  "coordinate",
  "traverse",
  "area",
  "parcel",
  "bearing",
  "consolidated",
];

const FORMATS: ReportFormat[] = ["pdf", "xlsx", "csv"];

interface ReportWizardProps {
  open: boolean;
  onClose: () => void;
}

export function ReportWizard({ open, onClose }: ReportWizardProps) {
  const { t } = useTranslation();
  const { reports, plugins } = useSurveyServices();
  const addToast = useNotificationStore((s) => s.addToast);
  const upsertReport = useProcessingStore((s) => s.upsertReport);
  const allLayers = useProjectStore((s) => s.layers);
  const layers = useMemo(
    () => allLayers.filter((l) => l.type === "vector"),
    [allLayers],
  );
  const cogoJobs = useCogoStore((s) => s.jobs);

  const [type, setType] = useState<ReportType>("traverse");
  const [format, setFormat] = useState<ReportFormat>("pdf");
  const [layerIds, setLayerIds] = useState<string[]>([]);
  const [cogoJobId, setCogoJobId] = useState("");
  const [running, setRunning] = useState(false);

  const templates = useMemo(() => reports.engine.listTemplates(), [reports]);
  const pluginTemplates = plugins.getContributions().reportTemplates;

  const run = async () => {
    setRunning(true);
    try {
      const jobId = crypto.randomUUID();
      upsertReport({
        id: jobId,
        type,
        format,
        status: "running",
        progress: 0,
      });

      const artifact = await reports.engine.generate({
        type,
        format,
        layerIds: layerIds.length ? layerIds : undefined,
        cogoJobId: cogoJobId || undefined,
        options:
          type === "traverse" && !cogoJobId
            ? {
                traverseInput: {
                  points: [
                    { id: "P1", easting: 500000, northing: 1200000 },
                    { id: "P2", easting: 500100, northing: 1200000 },
                    { id: "P3", easting: 500100, northing: 1200100 },
                    { id: "P4", easting: 500000, northing: 1200100 },
                  ],
                  legs: [
                    { bearing: 90, distance: 100 },
                    { bearing: 0, distance: 100 },
                    { bearing: 270, distance: 100 },
                    { bearing: 180, distance: 100 },
                  ],
                  adjust: true,
                },
              }
            : undefined,
      });

      upsertReport({
        id: jobId,
        type,
        format,
        status: "completed",
        progress: 100,
        rowCount: artifact.rowCount,
      });

      const url = URL.createObjectURL(artifact.blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = artifact.filename;
      a.click();
      URL.revokeObjectURL(url);
      addToast(t("report.done", "Report generated"), "success");
    } catch (e) {
      addToast(e instanceof Error ? e.message : t("report.failed"), "error");
    } finally {
      setRunning(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t("report.title", "Survey reports")}
      testId="report-wizard"
      wide
    >
      <Inspector>
        <InspectorSection title={t("report.settings", "Report settings")}>
          <FieldRow label={t("report.type", "Type")}>
            <select
              className="survey-input w-full"
              value={type}
              onChange={(e) => setType(e.target.value as ReportType)}
              data-testid="report-type"
            >
              {templates.map((tpl) => (
                <option key={tpl.id} value={tpl.type}>
                  {tpl.label}
                </option>
              ))}
              {pluginTemplates.map((tpl) => (
                <option key={tpl.id} value={tpl.type}>
                  {tpl.label} (plugin)
                </option>
              ))}
            </select>
          </FieldRow>
          <FieldRow label={t("report.format", "Format")}>
            <select
              className="survey-input w-full"
              value={format}
              onChange={(e) => setFormat(e.target.value as ReportFormat)}
            >
              {FORMATS.map((f) => (
                <option key={f} value={f}>
                  {f.toUpperCase()}
                </option>
              ))}
            </select>
          </FieldRow>
          {type !== "traverse" && (
            <FieldRow label={t("report.layers", "Layers")}>
              <select
                multiple
                className="survey-input w-full"
                value={layerIds}
                onChange={(e) =>
                  setLayerIds([...e.target.selectedOptions].map((o) => o.value))
                }
              >
                {layers.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </FieldRow>
          )}
          {type === "traverse" && (
            <FieldRow label={t("report.cogoJob", "COGO job")}>
              <select
                className="survey-input w-full"
                value={cogoJobId}
                onChange={(e) => setCogoJobId(e.target.value)}
              >
                <option value="">{t("report.sampleTraverse", "Sample traverse")}</option>
                {cogoJobs
                  .filter((j) => j.operation === "traverse" && j.status === "completed")
                  .map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.id.slice(0, 8)} — {j.operation}
                    </option>
                  ))}
              </select>
            </FieldRow>
          )}
        </InspectorSection>
        <div className="flex gap-2 p-3">
          <Button
            size="sm"
            variant="primary"
            disabled={running}
            onClick={() => void run()}
            data-testid="report-generate"
          >
            {running ? t("report.generating", "Generating…") : t("report.generate", "Generate")}
          </Button>
          <Button size="sm" variant="ghost" onClick={onClose}>
            {t("common.cancel", "Cancel")}
          </Button>
        </div>
      </Inspector>
    </Dialog>
  );
}
