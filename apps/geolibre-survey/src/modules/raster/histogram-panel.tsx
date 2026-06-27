import { useSurveyServices } from "@/core/providers";
import { useProjectStore } from "@survey/core";
import type { Histogram } from "@survey/raster";
import { Button } from "@survey/ui";
import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

export function HistogramPanel() {
  const { t } = useTranslation();
  const { raster } = useSurveyServices();
  const layers = useProjectStore((s) => s.layers);

  const cogLayers = useMemo(
    () => layers.filter((l) => l.type === "cog-raster"),
    [layers],
  );

  const [layerId, setLayerId] = useState("");
  const [band, setBand] = useState(0);
  const [hist, setHist] = useState<Histogram | null>(null);
  const [stats, setStats] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const selected = cogLayers.find((l) => l.id === layerId) ?? cogLayers[0];
  const sourceId = (
    selected?.metadata as { cogSourceId?: string } | undefined
  )?.cogSourceId;

  const load = useCallback(async () => {
    if (!sourceId) return;
    setBusy(true);
    try {
      const [histogram, statistics] = await Promise.all([
        raster.getHistogram(sourceId, band, 64),
        raster.getStatistics(sourceId, band),
      ]);
      setHist(histogram);
      setStats(
        `min ${statistics.min.toFixed(2)} · max ${statistics.max.toFixed(2)} · μ ${statistics.mean.toFixed(2)} · σ ${statistics.stddev.toFixed(2)}`,
      );
    } finally {
      setBusy(false);
    }
  }, [sourceId, band, raster]);

  const maxCount = hist ? Math.max(...hist.counts, 1) : 1;

  if (cogLayers.length === 0) {
    return (
      <p className="text-sm text-[var(--survey-text-muted)]">
        {t("raster.histogram.noLayers")}
      </p>
    );
  }

  return (
    <div className="space-y-3" data-testid="histogram-panel">
      <label className="block text-xs text-[var(--survey-text-muted)]">
        {t("raster.analysis.layer")}
        <select
          className="mt-1 w-full rounded border border-[var(--survey-border)] bg-[var(--survey-surface)] px-2 py-1 text-sm"
          value={selected?.id ?? ""}
          onChange={(e) => setLayerId(e.target.value)}
        >
          {cogLayers.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
      </label>

      <label className="block text-xs text-[var(--survey-text-muted)]">
        {t("raster.histogram.band")}
        <input
          type="number"
          min={0}
          className="mt-1 w-20 rounded border border-[var(--survey-border)] bg-[var(--survey-surface)] px-2 py-1 text-sm"
          value={band}
          onChange={(e) => setBand(Number(e.target.value))}
        />
      </label>

      <Button size="sm" disabled={busy || !sourceId} onClick={() => void load()}>
        {t("raster.histogram.load")}
      </Button>

      {stats ? (
        <p className="font-mono text-xs text-[var(--survey-text)]">{stats}</p>
      ) : null}

      {hist ? (
        <div
          className="flex h-24 items-end gap-px rounded border border-[var(--survey-border)] bg-[var(--survey-surface)] p-2"
          data-testid="histogram-chart"
        >
          {hist.counts.map((count, i) => (
            <div
              key={i}
              className="flex-1 bg-[var(--survey-accent)]"
              style={{ height: `${(count / maxCount) * 100}%`, minHeight: count > 0 ? 2 : 0 }}
              title={`${hist.bins[i]?.toFixed(2)}: ${count}`}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
