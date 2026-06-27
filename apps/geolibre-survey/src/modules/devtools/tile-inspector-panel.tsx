import { useSurveyServices } from "@/core/providers";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

function formatMb(bytes: number): string {
  return (bytes / (1024 * 1024)).toFixed(1);
}

export function TileInspectorPanel() {
  const { t } = useTranslation();
  const { tileScheduler, rasterCache } = useSurveyServices();
  const [queue, setQueue] = useState(tileScheduler.getQueueStats());
  const [cache, setCache] = useState({
    memoryBytes: 0,
    diskBytes: 0,
    entryCount: 0,
    diskEntryCount: 0,
  });

  useEffect(() => {
    const id = window.setInterval(() => {
      setQueue(tileScheduler.getQueueStats());
      void rasterCache.getStats().then(setCache);
    }, 750);
    return () => window.clearInterval(id);
  }, [tileScheduler, rasterCache]);

  return (
    <div className="space-y-1 text-xs font-mono" data-testid="tile-inspector-panel">
      <div className="font-medium">{t("devtools.tileQueue", "Tile queue")}</div>
      <div>
        {t("devtools.queued", "Queued")}: {queue.queued} · {t("devtools.loading", "Loading")}:{" "}
        {queue.loading} · {t("devtools.ready", "Ready")}: {queue.ready}
      </div>
      <div className="pt-1 font-medium">{t("devtools.rasterCache", "Raster cache")}</div>
      <div>
        {t("devtools.memory", "Memory")}: {formatMb(cache.memoryBytes)} MB ({cache.entryCount}{" "}
        {t("devtools.entries", "entries")})
      </div>
      <div>
        {t("devtools.disk", "Disk")}: {formatMb(cache.diskBytes)} MB ({cache.diskEntryCount}{" "}
        {t("devtools.entries", "entries")})
      </div>
    </div>
  );
}
