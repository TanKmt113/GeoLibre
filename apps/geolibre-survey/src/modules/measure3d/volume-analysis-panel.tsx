import { useSurveyServices } from "@/core/providers";
import { useMeasurementStore, useProjectStore } from "@survey/core";
import { Button, Panel } from "@survey/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function VolumeAnalysisPanel() {
  const { t } = useTranslation();
  const { measure3d, terrain } = useSurveyServices();
  const layers = useProjectStore((s) => s.layers);
  const addMeasurement = useMeasurementStore((s) => s.addMeasurement);
  const terrainLayers = layers.filter((l) => l.type === "terrain");
  const [layerId, setLayerId] = useState(terrainLayers[0]?.id ?? "");
  const [baseElevation, setBaseElevation] = useState(0);
  const [result, setResult] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const runVolume = async () => {
    const layer = layers.find((l) => l.id === layerId);
    if (!layer) return;
    const meta = layer.metadata as {
      terrainSourceId?: string;
      bounds?: [number, number, number, number];
    };
    const engineId = meta.terrainSourceId;
    const bounds = meta.bounds;
    if (!engineId || !bounds) return;
    const grid = terrain.getGrid(engineId);
    if (!grid) return;

    setBusy(true);
    try {
      const polygon: [number, number][] = [
        [bounds[0], bounds[1]],
        [bounds[2], bounds[1]],
        [bounds[2], bounds[3]],
        [bounds[0], bounds[3]],
        [bounds[0], bounds[1]],
      ];
      const stats = measure3d.computeVolume(
        { layerId, polygon, baseElevationM: baseElevation },
        grid,
      );
      addMeasurement({
        id: stats.id,
        type: "volume3d",
        value: stats.volumeM3,
        units: "m³",
        crs: "EPSG:4326",
        timestamp: Date.now(),
        layerId,
        dimension: "3d",
        volumeM3: stats.volumeM3,
        cutM3: stats.cutM3,
        fillM3: stats.fillM3,
      });
      setResult(
        t("measure3d.volumeResult", {
          volume: stats.volumeM3.toFixed(1),
          cut: stats.cutM3.toFixed(1),
          fill: stats.fillM3.toFixed(1),
        }),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel title={t("measure3d.volume.title")} data-testid="volume-analysis-panel">
      <div className="flex flex-col gap-3 p-2 text-sm">
        <label className="flex flex-col gap-1">
          <span>{t("measure3d.volume.terrainLayer")}</span>
          <select
            className="survey-input"
            value={layerId}
            onChange={(e) => setLayerId(e.target.value)}
          >
            {terrainLayers.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2">
          <span>{t("measure3d.volume.baseElevation")}</span>
          <input
            type="number"
            className="survey-input w-28"
            value={baseElevation}
            onChange={(e) => setBaseElevation(Number(e.target.value))}
          />
          <span className="text-[var(--survey-text-muted)]">m</span>
        </label>
        <Button size="sm" onClick={() => void runVolume()} disabled={busy || !layerId}>
          {t("measure3d.volume.run")}
        </Button>
        {result ? (
          <p className="font-mono text-xs text-[var(--survey-text)]">{result}</p>
        ) : null}
      </div>
    </Panel>
  );
}
