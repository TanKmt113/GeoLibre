import { useSurveyServices } from "@/core/providers";
import { useNotificationStore, useProjectStore } from "@survey/core";
import type { TerrainAnalysisOp } from "@survey/terrain";
import { Button } from "@survey/ui";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

const OPS: TerrainAnalysisOp[] = ["viewshed", "los", "watershed"];

export function TerrainAnalysisPanel() {
  const { t } = useTranslation();
  const { terrainAnalysis, bus } = useSurveyServices();
  const layers = useProjectStore((s) => s.layers);
  const addToast = useNotificationStore((s) => s.addToast);

  const terrainLayers = useMemo(
    () => layers.filter((l) => l.type === "terrain"),
    [layers],
  );

  const [layerId, setLayerId] = useState("");
  const [op, setOp] = useState<TerrainAnalysisOp>("viewshed");
  const [observerLng, setObserverLng] = useState(105.785);
  const [observerLat, setObserverLat] = useState(21.025);
  const [observerZ, setObserverZ] = useState(125);
  const [radiusM, setRadiusM] = useState(1500);
  const [toLng, setToLng] = useState(105.79);
  const [toLat, setToLat] = useState(21.03);
  const [toZ, setToZ] = useState(120);
  const [pourLng, setPourLng] = useState(105.784);
  const [pourLat, setPourLat] = useState(21.024);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<string | null>(null);

  const selected = terrainLayers.find((l) => l.id === layerId) ?? terrainLayers[0];
  const terrainSourceId = (
    selected?.metadata as { terrainSourceId?: string } | undefined
  )?.terrainSourceId;

  useEffect(() => {
    const off = bus.subscribe("terrain.analysis.progress", (ev) => {
      if (ev.jobId === activeJobId) setProgress(ev.percent);
    });
    return off;
  }, [bus, activeJobId]);

  const runAnalysis = useCallback(async () => {
    if (!terrainSourceId) return;
    setBusy(true);
    setProgress(0);
    setLastResult(null);
    try {
      const params: Record<string, unknown> =
        op === "viewshed"
          ? {
              observer: [observerLng, observerLat, observerZ] as [number, number, number],
              radiusM,
            }
          : op === "los"
            ? {
                from: [observerLng, observerLat, observerZ] as [number, number, number],
                to: [toLng, toLat, toZ] as [number, number, number],
              }
            : { pourPoint: [pourLng, pourLat] as [number, number] };

      const { jobId } = await terrainAnalysis.run({
        op,
        terrainLayerId: terrainSourceId,
        params,
      });
      setActiveJobId(jobId);
      const result = terrainAnalysis.getResult(jobId);
      if (op === "los" && result?.los) {
        setLastResult(
          result.los.clear
            ? t("terrain.analysis.losClear")
            : t("terrain.analysis.losBlocked", {
                lng: result.los.obstruction?.[0]?.toFixed(5) ?? "—",
                lat: result.los.obstruction?.[1]?.toFixed(5) ?? "—",
              }),
        );
      } else if (result?.resultLayerId) {
        setLastResult(t("terrain.analysis.overlayReady", { id: result.resultLayerId }));
      }
      addToast(t("terrain.analysis.done"), "success");
    } catch (e) {
      addToast(
        e instanceof Error ? e.message : t("terrain.analysis.failed"),
        "error",
      );
    } finally {
      setBusy(false);
      setActiveJobId(null);
    }
  }, [
    terrainSourceId,
    op,
    observerLng,
    observerLat,
    observerZ,
    radiusM,
    toLng,
    toLat,
    toZ,
    pourLng,
    pourLat,
    terrainAnalysis,
    addToast,
    t,
  ]);

  const cancel = () => {
    if (activeJobId) terrainAnalysis.cancel(activeJobId);
  };

  if (terrainLayers.length === 0) {
    return (
      <p className="text-sm text-[var(--survey-text-muted)]">
        {t("terrain.analysis.noLayers")}
      </p>
    );
  }

  return (
    <div className="space-y-4" data-testid="terrain-analysis-panel">
      <label className="block text-xs text-[var(--survey-text-muted)]">
        {t("terrain.analysis.layer")}
        <select
          className="mt-1 w-full rounded border border-[var(--survey-border)] bg-[var(--survey-surface)] px-2 py-1 text-sm"
          value={selected?.id ?? ""}
          onChange={(e) => setLayerId(e.target.value)}
        >
          {terrainLayers.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
      </label>

      <div className="flex flex-wrap gap-2">
        {OPS.map((kind) => (
          <Button
            key={kind}
            size="sm"
            variant={op === kind ? "primary" : "secondary"}
            onClick={() => setOp(kind)}
            data-testid={`terrain-analysis-op-${kind}`}
          >
            {t(`terrain.analysis.op.${kind}`)}
          </Button>
        ))}
      </div>

      {op === "viewshed" || op === "los" ? (
        <div className="grid grid-cols-3 gap-2 text-sm">
          <label>
            {t("terrain.analysis.lng")}
            <input
              type="number"
              step="0.0001"
              className="survey-input mt-1 w-full"
              value={observerLng}
              onChange={(e) => setObserverLng(Number(e.target.value))}
            />
          </label>
          <label>
            {t("terrain.analysis.lat")}
            <input
              type="number"
              step="0.0001"
              className="survey-input mt-1 w-full"
              value={observerLat}
              onChange={(e) => setObserverLat(Number(e.target.value))}
            />
          </label>
          <label>
            {t("terrain.analysis.elev")}
            <input
              type="number"
              className="survey-input mt-1 w-full"
              value={observerZ}
              onChange={(e) => setObserverZ(Number(e.target.value))}
            />
          </label>
        </div>
      ) : null}

      {op === "viewshed" ? (
        <label className="block text-sm">
          {t("terrain.analysis.radius")}
          <input
            type="number"
            min={100}
            className="survey-input mt-1 w-32"
            value={radiusM}
            onChange={(e) => setRadiusM(Number(e.target.value))}
          />
        </label>
      ) : null}

      {op === "los" ? (
        <div className="grid grid-cols-3 gap-2 text-sm">
          <label>
            {t("terrain.analysis.toLng")}
            <input
              type="number"
              step="0.0001"
              className="survey-input mt-1 w-full"
              value={toLng}
              onChange={(e) => setToLng(Number(e.target.value))}
            />
          </label>
          <label>
            {t("terrain.analysis.toLat")}
            <input
              type="number"
              step="0.0001"
              className="survey-input mt-1 w-full"
              value={toLat}
              onChange={(e) => setToLat(Number(e.target.value))}
            />
          </label>
          <label>
            {t("terrain.analysis.toElev")}
            <input
              type="number"
              className="survey-input mt-1 w-full"
              value={toZ}
              onChange={(e) => setToZ(Number(e.target.value))}
            />
          </label>
        </div>
      ) : null}

      {op === "watershed" ? (
        <div className="grid grid-cols-2 gap-2 text-sm">
          <label>
            {t("terrain.analysis.pourLng")}
            <input
              type="number"
              step="0.0001"
              className="survey-input mt-1 w-full"
              value={pourLng}
              onChange={(e) => setPourLng(Number(e.target.value))}
            />
          </label>
          <label>
            {t("terrain.analysis.pourLat")}
            <input
              type="number"
              step="0.0001"
              className="survey-input mt-1 w-full"
              value={pourLat}
              onChange={(e) => setPourLat(Number(e.target.value))}
            />
          </label>
        </div>
      ) : null}

      <div className="flex gap-2">
        <Button size="sm" disabled={busy || !terrainSourceId} onClick={() => void runAnalysis()}>
          {t("terrain.analysis.run")}
        </Button>
        <Button size="sm" variant="ghost" disabled={!busy} onClick={cancel}>
          {t("terrain.analysis.cancel")}
        </Button>
      </div>

      {busy ? (
        <p className="text-xs text-[var(--survey-text-muted)]">
          {t("terrain.analysis.progress", { percent: progress })}
        </p>
      ) : null}
      {lastResult ? (
        <p className="font-mono text-xs text-[var(--survey-text)]">{lastResult}</p>
      ) : null}
    </div>
  );
}
