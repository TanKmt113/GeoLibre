import { useLidarStore, useProjectStore, type BBox3D } from "@survey/core";
import { Panel } from "@survey/ui";
import { useTranslation } from "react-i18next";

const COLOR_MODES = [
  "elevation",
  "classification",
  "intensity",
  "rgb",
  "single",
] as const;

export function PointCloudPanel() {
  const { t } = useTranslation();
  const colorMode = useLidarStore((s) => s.colorMode);
  const pointSize = useLidarStore((s) => s.pointSize);
  const edlEnabled = useLidarStore((s) => s.edlEnabled);
  const clippingBox = useLidarStore((s) => s.clippingBox);
  const setColorMode = useLidarStore((s) => s.setColorMode);
  const setPointSize = useLidarStore((s) => s.setPointSize);
  const setEdlEnabled = useLidarStore((s) => s.setEdlEnabled);
  const setClippingBox = useLidarStore((s) => s.setClippingBox);
  const updateLayer3d = useProjectStore((s) => s.updateLayer3d);
  const activeLayerId = useLidarStore((s) => s.activeLayerId);
  const datasets = useLidarStore((s) => Object.values(s.datasets));
  const active = datasets.find((d) => d.layerId === activeLayerId) ?? datasets[0];

  const applyClipping = (box: BBox3D | null) => {
    setClippingBox(box);
    if (active?.layerId) {
      updateLayer3d(active.layerId, { clippingBox: box ?? undefined });
    }
  };

  return (
    <Panel title={t("lidar.panel.title")} data-testid="point-cloud-panel">
      <div className="flex flex-col gap-3 p-2 text-sm">
        {active ? (
          <p className="text-[var(--survey-text-muted)]">
            {t("lidar.panel.points", { count: active.pointCount?.toLocaleString() ?? "—" })}
          </p>
        ) : (
          <p className="text-[var(--survey-text-muted)]">{t("lidar.panel.empty")}</p>
        )}
        <label className="flex flex-col gap-1">
          <span>{t("lidar.panel.colorMode")}</span>
          <select
            className="survey-input"
            value={colorMode}
            onChange={(e) => {
              const mode = e.target.value as typeof colorMode;
              setColorMode(mode);
              if (active?.layerId) updateLayer3d(active.layerId, { colorMode: mode });
            }}
            data-testid="lidar-color-mode"
          >
            {COLOR_MODES.map((mode) => (
              <option key={mode} value={mode}>
                {t(`lidar.colorMode.${mode}`)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2">
          <span>{t("lidar.panel.pointSize")}</span>
          <input
            type="range"
            min={1}
            max={8}
            value={pointSize}
            onChange={(e) => {
              const px = Number(e.target.value);
              setPointSize(px);
              if (active?.layerId) updateLayer3d(active.layerId, { pointSize: px });
            }}
            className="survey-range flex-1"
          />
          <span className="w-6 text-right tabular-nums">{pointSize}</span>
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            className="survey-checkbox"
            checked={edlEnabled}
            onChange={(e) => {
              setEdlEnabled(e.target.checked);
              if (active?.layerId) {
                updateLayer3d(active.layerId, { edlEnabled: e.target.checked });
              }
            }}
            data-testid="lidar-edl-toggle"
          />
          <span>{t("lidar.panel.edl")}</span>
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            className="survey-checkbox"
            checked={clippingBox != null}
            onChange={(e) => {
              if (!e.target.checked) {
                applyClipping(null);
                return;
              }
              applyClipping(
                clippingBox ?? {
                  minX: -180,
                  minY: -90,
                  minZ: -100,
                  maxX: 180,
                  maxY: 90,
                  maxZ: 5000,
                },
              );
            }}
            data-testid="lidar-clipping-toggle"
          />
          <span>{t("lidar.panel.clipping")}</span>
        </label>
      </div>
    </Panel>
  );
}
