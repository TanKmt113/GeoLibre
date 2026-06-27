import { Measure3dToolbar } from "@/modules/measure3d/measure3d-toolbar";
import { PointCloudPanel } from "@/modules/lidar/point-cloud-panel";
import { HistogramPanel } from "@/modules/raster/histogram-panel";
import { RasterAnalysisPanel } from "@/modules/raster/raster-analysis-panel";
import { TerrainAnalysisPanel } from "@/modules/terrain/terrain-analysis-panel";
import { VolumeAnalysisPanel } from "@/modules/measure3d/volume-analysis-panel";
import { MeasurementHistoryPanel } from "@/modules/survey/measurement-history-panel";
import { ProfilePanel } from "@/modules/analysis/profile-panel";
import { SectionPanel } from "@/modules/analysis/section-panel";
import { Dialog } from "@survey/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export type AnalysisTab =
  | "lidar"
  | "raster"
  | "terrain"
  | "profile"
  | "section"
  | "volume"
  | "measure3d";

export function AnalysisWorkspaceHost({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [tab, setTab] = useState<AnalysisTab>("lidar");

  const tabs: { id: AnalysisTab; label: string }[] = [
    { id: "lidar", label: t("analysis.tab.lidar", "LiDAR") },
    { id: "raster", label: t("analysis.tab.raster", "Raster") },
    { id: "terrain", label: t("analysis.tab.terrain", "Terrain") },
    { id: "profile", label: t("analysis.tab.profile", "Profile") },
    { id: "section", label: t("analysis.tab.section", "Section") },
    { id: "volume", label: t("analysis.tab.volume", "Volume") },
    { id: "measure3d", label: t("analysis.tab.measure3d", "3D measure") },
  ];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t("analysis.title", "Analysis workspace")}
      testId="analysis-workspace-dialog"
      mapMode
      wide
    >
      <div className="flex flex-wrap gap-1 border-b border-[var(--survey-border)] pb-2">
        {tabs.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            className={`rounded px-2 py-1 text-xs ${
              tab === id
                ? "bg-[var(--survey-panel-header)] font-medium"
                : "text-[var(--survey-muted)]"
            }`}
            onClick={() => setTab(id)}
            data-testid={`analysis-tab-${id}`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="mt-4 max-h-[70vh] space-y-4 overflow-auto">
        {tab === "lidar" ? <PointCloudPanel /> : null}
        {tab === "raster" ? (
          <div className="space-y-6">
            <RasterAnalysisPanel />
            <HistogramPanel />
          </div>
        ) : null}
        {tab === "terrain" ? <TerrainAnalysisPanel /> : null}
        {tab === "profile" ? <ProfilePanel /> : null}
        {tab === "section" ? <SectionPanel /> : null}
        {tab === "volume" ? <VolumeAnalysisPanel /> : null}
        {tab === "measure3d" ? (
          <div className="space-y-4">
            <Measure3dToolbar />
            <MeasurementHistoryPanel />
          </div>
        ) : null}
      </div>
    </Dialog>
  );
}
