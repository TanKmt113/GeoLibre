import { GpuMonitorPanel } from "@/modules/devtools/gpu-monitor-panel";
import { PerformancePanel } from "@/modules/devtools/performance-panel";
import { PointCloudInspectorPanel } from "@/modules/devtools/point-cloud-inspector-panel";
import { TileInspectorPanel } from "@/modules/devtools/tile-inspector-panel";
import { WorkerMonitor } from "@/modules/devtools/worker-monitor";
import { useTranslation } from "react-i18next";

export function PerformanceDashboard() {
  const { t } = useTranslation();

  return (
    <div className="space-y-3" data-testid="performance-dashboard">
      <section>
        <h4 className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--survey-muted)]">
          {t("devtools.sectionGpu", "GPU & FPS")}
        </h4>
        <GpuMonitorPanel />
      </section>
      <section>
        <h4 className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--survey-muted)]">
          {t("devtools.sectionMemory", "Memory & layers")}
        </h4>
        <PerformancePanel />
      </section>
      <section>
        <h4 className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--survey-muted)]">
          {t("devtools.sectionTiles", "Tiles & cache")}
        </h4>
        <TileInspectorPanel />
      </section>
      <section>
        <h4 className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--survey-muted)]">
          {t("devtools.sectionPointCloud", "Point clouds")}
        </h4>
        <PointCloudInspectorPanel />
      </section>
      <section>
        <h4 className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--survey-muted)]">
          {t("devtools.sectionWorkers", "Workers")}
        </h4>
        <WorkerMonitor />
      </section>
    </div>
  );
}
