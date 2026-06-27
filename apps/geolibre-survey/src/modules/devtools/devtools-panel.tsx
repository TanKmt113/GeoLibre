import { DuckdbConsole } from "@/modules/devtools/duckdb-console";
import { GpuMonitorPanel } from "@/modules/devtools/gpu-monitor-panel";
import { PerformanceDashboard } from "@/modules/devtools/performance-dashboard";
import { PerformancePanel } from "@/modules/devtools/performance-panel";
import { PointCloudInspectorPanel } from "@/modules/devtools/point-cloud-inspector-panel";
import { TileInspectorPanel } from "@/modules/devtools/tile-inspector-panel";
import { WorkerMonitor } from "@/modules/devtools/worker-monitor";
import { ProjectionViewer } from "@/modules/coords/projection-viewer";
import { Panel } from "@survey/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";

type DevTab =
  | "dashboard"
  | "duckdb"
  | "workers"
  | "performance"
  | "gpu"
  | "tiles"
  | "pointcloud"
  | "projections";

export function DevToolsPanel() {
  const { t } = useTranslation();
  const [tab, setTab] = useState<DevTab>("dashboard");

  const tabs: { id: DevTab; label: string }[] = [
    { id: "dashboard", label: t("devtools.tabDashboard", "Dashboard") },
    { id: "gpu", label: t("devtools.tabGpu", "GPU") },
    { id: "tiles", label: t("devtools.tabTiles", "Tiles") },
    { id: "pointcloud", label: t("devtools.tabPointCloud", "LiDAR") },
    { id: "duckdb", label: t("devtools.tabDuckdb", "DuckDB") },
    { id: "workers", label: t("devtools.tabWorkers", "Workers") },
    { id: "performance", label: t("devtools.tabPerf", "Performance") },
    { id: "projections", label: t("devtools.tabCrs", "CRS") },
  ];

  return (
    <Panel
      title={t("devtools.title", "Developer tools")}
      className="max-h-72 border-t"
      data-testid="devtools-panel"
    >
      <div className="flex flex-wrap gap-1 border-b border-[var(--survey-border)] p-2">
        {tabs.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            className={`rounded px-2 py-0.5 text-xs ${
              tab === id
                ? "bg-[var(--survey-panel-header)] font-medium"
                : "text-[var(--survey-muted)]"
            }`}
            onClick={() => setTab(id)}
            data-testid={`devtools-tab-${id}`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="max-h-56 overflow-auto p-2">
        {tab === "dashboard" ? <PerformanceDashboard /> : null}
        {tab === "duckdb" ? <DuckdbConsole /> : null}
        {tab === "workers" ? <WorkerMonitor /> : null}
        {tab === "performance" ? <PerformancePanel /> : null}
        {tab === "gpu" ? <GpuMonitorPanel /> : null}
        {tab === "tiles" ? <TileInspectorPanel /> : null}
        {tab === "pointcloud" ? <PointCloudInspectorPanel /> : null}
        {tab === "projections" ? <ProjectionViewer /> : null}
      </div>
    </Panel>
  );
}
