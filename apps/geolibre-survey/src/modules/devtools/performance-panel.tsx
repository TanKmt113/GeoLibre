import { useSurveyServices } from "@/core/providers";
import { useAppStore, useDuckdbStore, useFeatureStore, useProjectStore } from "@survey/core";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

export function PerformancePanel() {
  const { t } = useTranslation();
  const { gpu } = useSurveyServices();
  const showFps = useAppStore((s) => s.settings.performance.showFps);
  const memoryMb = useDuckdbStore((s) => s.memoryEstimateMb);
  const tableCount = useDuckdbStore((s) => s.registeredTables.size);
  const duckStatus = useDuckdbStore((s) => s.status);
  const layerCount = useProjectStore((s) => s.layers.length);
  const featureLayers = useFeatureStore((s) => s.layers.size);
  const [fps, setFps] = useState(0);

  useEffect(() => {
    if (!showFps) {
      setFps(0);
      return;
    }
    gpu.fps.start();
    const id = window.setInterval(() => setFps(gpu.fps.getFps()), 400);
    return () => window.clearInterval(id);
  }, [showFps, gpu]);

  const heapMb =
    typeof performance !== "undefined" &&
    "memory" in performance &&
    (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory
      ? (
          (performance as Performance & { memory: { usedJSHeapSize: number } }).memory
            .usedJSHeapSize /
          (1024 * 1024)
        ).toFixed(1)
      : null;

  return (
    <div className="space-y-1 text-xs font-mono" data-testid="performance-panel">
      <div>FPS: {showFps ? fps : t("devtools.fpsOff", "off")}</div>
      {heapMb ? <div>JS heap: {heapMb} MB</div> : null}
      <div>DuckDB: {duckStatus}</div>
      <div>
        {t("devtools.tables", "Tables")}: {tableCount} · {memoryMb.toFixed(1)} MB est.
      </div>
      <div>
        {t("devtools.layers", "Layers")}: {layerCount} · {t("devtools.featureStores", "feature stores")}:{" "}
        {featureLayers}
      </div>
    </div>
  );
}
