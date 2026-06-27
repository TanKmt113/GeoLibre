import { useLidarStore, useProjectStore, type BBox3D } from "@survey/core";
import { Button } from "@survey/ui";
import { useTranslation } from "react-i18next";

const DEFAULT_SECTION: BBox3D = {
  minX: 105.78,
  minY: 21.02,
  minZ: 0,
  maxX: 105.79,
  maxY: 21.03,
  maxZ: 200,
};

export function SectionPanel() {
  const { t } = useTranslation();
  const activeLayerId = useLidarStore((s) => s.activeLayerId);
  const updateLayer3d = useProjectStore((s) => s.updateLayer3d);
  const layers = useProjectStore((s) => s.layers);
  const target = layers.find((l) => l.id === activeLayerId) ?? layers.find((l) => l.type === "pointcloud");
  const sectionBox = (target?.metadata as { sectionBox?: BBox3D } | undefined)?.sectionBox;

  const applySection = (box: BBox3D | null) => {
    if (!target) return;
    updateLayer3d(target.id, { sectionBox: box ?? undefined });
  };

  if (!target) {
    return (
      <p className="text-sm text-[var(--survey-muted)]" data-testid="section-panel-empty">
        {t("analysis.section.noLayer", "Add a point cloud or terrain layer first.")}
      </p>
    );
  }

  return (
    <div className="space-y-3 text-sm" data-testid="section-panel">
      <p className="text-[var(--survey-muted)]">
        {t("analysis.section.layer", "Layer")}: {target.name}
      </p>
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          className="survey-checkbox"
          checked={sectionBox != null}
          onChange={(e) => applySection(e.target.checked ? (sectionBox ?? DEFAULT_SECTION) : null)}
        />
        <span>{t("analysis.section.enable", "Enable section box")}</span>
      </label>
      {sectionBox ? (
        <div className="grid grid-cols-2 gap-2 font-mono text-xs">
          <div>Z min: {sectionBox.minZ.toFixed(1)}</div>
          <div>Z max: {sectionBox.maxZ.toFixed(1)}</div>
        </div>
      ) : null}
      <Button size="sm" variant="secondary" onClick={() => applySection(DEFAULT_SECTION)}>
        {t("analysis.section.reset", "Reset box")}
      </Button>
    </div>
  );
}
