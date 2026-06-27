import { useLidarStore } from "@survey/core";
import { useTranslation } from "react-i18next";

export function PointCloudInspectorPanel() {
  const { t } = useTranslation();
  const datasets = useLidarStore((s) => s.datasets);
  const activeLayerId = useLidarStore((s) => s.activeLayerId);
  const colorMode = useLidarStore((s) => s.colorMode);
  const pointSize = useLidarStore((s) => s.pointSize);
  const edlEnabled = useLidarStore((s) => s.edlEnabled);
  const clippingBox = useLidarStore((s) => s.clippingBox);

  const rows = Object.values(datasets);

  return (
    <div className="space-y-2 text-xs" data-testid="point-cloud-inspector-panel">
      <p className="text-[var(--survey-muted)]">
        {t("devtools.pointCloudCount", "{{count}} datasets", { count: rows.length })}
      </p>
      <div className="font-mono">
        <div>
          {t("devtools.activeLayer", "Active")}: {activeLayerId ?? "—"}
        </div>
        <div>
          {t("devtools.colorMode", "Color")}: {colorMode} · {t("devtools.pointSize", "size")}:{" "}
          {pointSize}px
        </div>
        <div>
          EDL: {edlEnabled ? t("common.yes", "Yes") : t("common.no", "No")}
        </div>
        {clippingBox ? (
          <div>
            {t("devtools.clipBox", "Clip box")}: z {clippingBox.minZ.toFixed(1)}–
            {clippingBox.maxZ.toFixed(1)}
          </div>
        ) : null}
      </div>
      <ul className="max-h-32 space-y-1 overflow-auto">
        {rows.length === 0 ? (
          <li className="text-[var(--survey-muted)]">
            {t("devtools.noPointClouds", "No point cloud layers")}
          </li>
        ) : (
          rows.map((ds) => (
            <li
              key={ds.id}
              className="rounded border border-[var(--survey-border)] px-2 py-1 font-mono"
            >
              <span className="font-medium">{ds.layerId}</span> — {ds.format} — {ds.status}
              {ds.pointCount != null ? ` · ${ds.pointCount.toLocaleString()} pts` : ""}
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
