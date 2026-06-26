import { useAppStore, useDuckdbStore, useFeatureStore, useProjectStore } from "@survey/core";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

export function PerformancePanel() {
  const { t } = useTranslation();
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
    let frames = 0;
    let last = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      frames++;
      if (now - last >= 1000) {
        setFps(frames);
        frames = 0;
        last = now;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [showFps]);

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
