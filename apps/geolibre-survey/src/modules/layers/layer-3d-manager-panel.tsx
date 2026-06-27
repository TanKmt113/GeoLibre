import {
  getLayer3dMetadata,
  isLayer3DCapable,
  useLidarStore,
  useProjectStore,
} from "@survey/core";
import { Panel } from "@survey/ui";
import { useTranslation } from "react-i18next";
import { Layer3DControls } from "./layer-3d-controls";

export function Layer3DManagerPanel() {
  const { t } = useTranslation();
  const layers = useProjectStore((s) => s.layers);
  const updateLayer3d = useProjectStore((s) => s.updateLayer3d);
  const setClippingBox = useLidarStore((s) => s.setClippingBox);
  const globalClipping = useLidarStore((s) => s.clippingBox);

  const layers3d = layers.filter((l) => isLayer3DCapable(l.type));

  return (
    <Panel title={t("layer3d.manager.title")} data-testid="layer-3d-manager-panel">
      {layers3d.length === 0 ? (
        <p className="p-3 text-sm text-[var(--survey-text-muted)]">
          {t("layer3d.manager.empty")}
        </p>
      ) : (
        <ul className="divide-y divide-[var(--survey-border-subtle)]">
          {layers3d.map((layer) => {
            const layer3d = getLayer3dMetadata(layer.metadata);
            return (
              <li key={layer.id} className="flex flex-col gap-2 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-medium">{layer.name}</span>
                  <span className="rounded bg-[var(--survey-panel-header)] px-1.5 py-0.5 text-[10px] uppercase text-[var(--survey-text-muted)]">
                    {layer.type}
                  </span>
                </div>
                <Layer3DControls
                  layer={layer}
                  layer3d={layer3d}
                  clippingBox={layer3d.clippingBox ?? globalClipping}
                  onChange={(patch) => updateLayer3d(layer.id, patch)}
                  onClippingChange={(box) => {
                    setClippingBox(box);
                    updateLayer3d(layer.id, { clippingBox: box ?? undefined });
                  }}
                />
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
