import { useSurveyServices } from "@/core/providers";
import {
  createAddLayerCommand,
  useDuckdbStore,
  useFeatureStore,
  useProcessingStore,
  useProjectStore,
  type GeoFeature,
} from "@survey/core";
import {
  extractPointsFromFeatures,
  extractPointsFromRows,
} from "@survey/coords";
import { Button, Dialog } from "@survey/ui";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

interface BatchTransformDialogProps {
  open: boolean;
  onClose: () => void;
}

async function resolveLayerPoints(
  layerId: string,
  duckdb: ReturnType<typeof import("@/core/providers").useSurveyServices>["duckdb"],
): Promise<{ points: ReturnType<typeof extractPointsFromFeatures>; source: "features" | "duckdb" | "none" }> {
  const features = useFeatureStore.getState().getFeaturePage(layerId, 0, 1_000_000);
  const fromFeatures = extractPointsFromFeatures(features);
  if (fromFeatures.length > 0) {
    return { points: fromFeatures, source: "features" };
  }

  const tableId =
    useDuckdbStore.getState().getTableByLayer(layerId)?.tableId ??
    `layer_${layerId.replace(/-/g, "_")}`;
  const reg = useDuckdbStore.getState().registeredTables.get(tableId);
  if (reg) {
    try {
      const page = await duckdb.query.query<{ [key: string]: unknown }>(
        `SELECT * FROM "${tableId.replace(/"/g, '""')}"`,
      );
      const fromRows = extractPointsFromRows(page.rows);
      if (fromRows.length > 0) {
        return { points: fromRows, source: "duckdb" };
      }
    } catch {
      /* fall through */
    }
  }

  return { points: [], source: "none" };
}

export function BatchTransformDialog({ open, onClose }: BatchTransformDialogProps) {
  const { t } = useTranslation();
  const { coords, commands, duckdb } = useSurveyServices();
  const allLayers = useProjectStore((s) => s.layers);
  const layers = useMemo(
    () => allLayers.filter((l) => l.type === "vector"),
    [allLayers],
  );
  const [layerId, setLayerId] = useState("");
  const [sourceId, setSourceId] = useState("wgs84");
  const [targetId, setTargetId] = useState("vn2000-ha-noi-3");
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [summary, setSummary] = useState<string | null>(null);
  const [pointCount, setPointCount] = useState(0);

  const featureRevision = useFeatureStore((s) =>
    layerId ? (s.layers.get(layerId)?.revision ?? 0) : 0,
  );

  const selectedLayer = layers.find((l) => l.id === layerId);
  const metadataCount =
    (selectedLayer?.metadata?.stats as { featureCount?: number } | undefined)
      ?.featureCount ?? 0;

  const projections = useMemo(
    () => coords.registry.list(),
    [coords.registry],
  );

  const vnTargets = useMemo(
    () => projections.filter((p) => p.id.startsWith("vn2000-")),
    [projections],
  );

  useEffect(() => {
    if (!layerId && layers[0]) setLayerId(layers[0].id);
  }, [layerId, layers]);

  useEffect(() => {
    if (!open || !layerId) {
      setPointCount(0);
      return;
    }
    let cancelled = false;
    void resolveLayerPoints(layerId, duckdb).then(({ points }) => {
      if (!cancelled) setPointCount(points.length);
    });
    return () => {
      cancelled = true;
    };
  }, [open, layerId, featureRevision, duckdb]);

  const runTransform = async () => {
    if (!layerId) return;
    const { points } = await resolveLayerPoints(layerId, duckdb);
    if (!points.length) {
      if (metadataCount > 0) {
        setSummary(
          t(
            "coords.noPointsReload",
            "Layer has {{count}} features in metadata but geometry is not loaded. Re-import the source file, then try again.",
            { count: metadataCount },
          ),
        );
      } else {
        setSummary(t("coords.noPoints", "No point features in layer"));
      }
      return;
    }

    const jobId = crypto.randomUUID();
    setRunning(true);
    setProgress(0);
    setSummary(null);

    useProcessingStore.getState().upsertTransformation({
      id: jobId,
      layerId,
      sourceProjectionId: sourceId,
      targetProjectionId: targetId,
      status: "running",
      progress: 0,
      successCount: 0,
      failureCount: 0,
    });

    try {
      const result = await coords.engine.batchTransform({
        jobId,
        points,
        sourceProjectionId: sourceId,
        targetProjectionId: targetId,
        onProgress: setProgress,
      });

      const outFeatures: GeoFeature[] = result.points
        .filter((p) => !p.error)
        .map((p, i) => ({
          id: p.id ?? `tr-${i}`,
          type: "Feature",
          layerId: "",
          geometry: {
            type: "Point",
            coordinates: [p.x, p.y],
          },
          properties: {
            sourceId: p.id ?? "",
            x: p.x,
            y: p.y,
          },
        }));

      const sourceLayer = layers.find((l) => l.id === layerId);
      const order = useProjectStore.getState().layers.length;
      const newLayerId = crypto.randomUUID();
      const tagged = outFeatures.map((f) => ({ ...f, layerId: newLayerId }));

      useFeatureStore.getState().setLayerData(newLayerId, tagged);
      await commands.execute(
        createAddLayerCommand({
          id: newLayerId,
          type: "vector",
          name: `${sourceLayer?.name ?? "layer"} (${targetId})`,
          visible: true,
          opacity: 1,
          parentId: null,
          order,
          metadata: {
            sourceLayerId: layerId,
            targetProjectionId: targetId,
            transformJobId: jobId,
          },
        }),
      );

      setSummary(
        t("coords.transformSummary", {
          defaultValue: "{{ok}} ok, {{fail}} failed",
          ok: result.successCount,
          fail: result.failureCount,
        }),
      );
      useProcessingStore.getState().upsertTransformation({
        id: jobId,
        layerId,
        sourceProjectionId: sourceId,
        targetProjectionId: targetId,
        status: "completed",
        progress: 100,
        successCount: result.successCount,
        failureCount: result.failureCount,
      });
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      setSummary(message);
      useProcessingStore.getState().upsertTransformation({
        id: jobId,
        layerId,
        sourceProjectionId: sourceId,
        targetProjectionId: targetId,
        status: "failed",
        progress: progress,
        successCount: 0,
        failureCount: points.length,
        error: message,
      });
    } finally {
      setRunning(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t("coords.batchTitle", "Batch coordinate transform")}
      testId="batch-transform-dialog"
    >
      <div className="flex flex-col gap-3 p-4">
        <label className="flex flex-col gap-1 text-sm">
          {t("coords.sourceLayer", "Source layer")}
          <select
            className="rounded border px-2 py-1"
            value={layerId}
            onChange={(e) => {
              setLayerId(e.target.value);
              setSummary(null);
            }}
            data-testid="batch-transform-layer"
          >
            {layers.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </label>
        {layerId ? (
          <p className="text-xs text-[var(--survey-muted)]" data-testid="batch-transform-point-count">
            {t("coords.pointCount", "{{count}} points ready", { count: pointCount })}
            {metadataCount > pointCount
              ? ` · ${t("coords.metadataCount", "{{count}} in layer metadata", { count: metadataCount })}`
              : ""}
          </p>
        ) : null}
        <label className="flex flex-col gap-1 text-sm">
          {t("coords.sourceCrs", "Source CRS")}
          <select
            className="rounded border px-2 py-1"
            value={sourceId}
            onChange={(e) => setSourceId(e.target.value)}
            data-testid="batch-transform-source"
          >
            {projections
              .filter((p) => !p.id.startsWith("vn2000-") || p.id === sourceId)
              .slice(0, 20)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            <option value="wgs84">WGS 84</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          {t("coords.targetCrs", "Target CRS")}
          <select
            className="rounded border px-2 py-1"
            value={targetId}
            onChange={(e) => setTargetId(e.target.value)}
            data-testid="batch-transform-target"
          >
            {vnTargets.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
        {running ? (
          <div className="text-sm" data-testid="batch-transform-progress">
            {t("coords.progress", "Progress")}: {progress}%
          </div>
        ) : null}
        {summary ? (
          <div className="text-sm text-[var(--survey-muted)]" data-testid="batch-transform-summary">
            {summary}
          </div>
        ) : null}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={running}>
            {t("common.cancel")}
          </Button>
          <Button
            onClick={() => void runTransform()}
            disabled={running || !layerId || pointCount === 0}
          >
            {t("coords.runTransform", "Transform")}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
