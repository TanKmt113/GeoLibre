import { DuckdbConsole } from "@/modules/devtools/duckdb-console";
import { PerformancePanel } from "@/modules/devtools/performance-panel";
import { WorkerMonitor } from "@/modules/devtools/worker-monitor";
import { ProjectionViewer } from "@/modules/coords/projection-viewer";
import { Panel } from "@survey/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";

type DevTab = "duckdb" | "workers" | "performance" | "projections";

export function DevToolsPanel() {
  const { t } = useTranslation();
  const [tab, setTab] = useState<DevTab>("duckdb");

  return (
    <Panel
      title={t("devtools.title", "Developer tools")}
      className="max-h-64 border-t"
      data-testid="devtools-panel"
    >
      <div className="flex flex-wrap gap-1 border-b border-[var(--survey-border)] p-2">
        {(
          [
            ["duckdb", t("devtools.tabDuckdb", "DuckDB")],
            ["workers", t("devtools.tabWorkers", "Workers")],
            ["performance", t("devtools.tabPerf", "Performance")],
            ["projections", t("devtools.tabCrs", "CRS")],
          ] as const
        ).map(([id, label]) => (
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
      <div className="p-2">
        {tab === "duckdb" ? <DuckdbConsole /> : null}
        {tab === "workers" ? <WorkerMonitor /> : null}
        {tab === "performance" ? <PerformancePanel /> : null}
        {tab === "projections" ? <ProjectionViewer /> : null}
      </div>
    </Panel>
  );
}
