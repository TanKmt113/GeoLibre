import type { LayerNode, Layer3DMetadata, BBox3D } from "@survey/core";
import { useTranslation } from "react-i18next";

interface Layer3DControlsProps {
  layer: LayerNode;
  layer3d: Layer3DMetadata;
  onChange: (patch: Partial<Layer3DMetadata>) => void;
}

export function TerrainLayer3DControls({
  layer3d,
  onChange,
}: Layer3DControlsProps) {
  const { t } = useTranslation();
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="min-w-28 text-[var(--survey-text-muted)]">
        {t("layer3d.elevationOffset")}
      </span>
      <input
        type="range"
        className="survey-range flex-1"
        min={-50}
        max={50}
        value={layer3d.elevationOffset ?? 0}
        onChange={(e) =>
          onChange({ elevationOffset: Number(e.target.value) })
        }
        data-testid="layer3d-terrain-offset"
      />
      <span className="w-10 text-right tabular-nums">
        {layer3d.elevationOffset ?? 0} m
      </span>
    </label>
  );
}

export function CogLayer3DControls({ layer3d, onChange }: Layer3DControlsProps) {
  const { t } = useTranslation();
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="min-w-28 text-[var(--survey-text-muted)]">
        {t("layer3d.opacity3d")}
      </span>
      <input
        type="range"
        className="survey-range flex-1"
        min={5}
        max={100}
        value={Math.round((layer3d.opacity3d ?? 1) * 100)}
        onChange={(e) =>
          onChange({ opacity3d: Number(e.target.value) / 100 })
        }
        data-testid="layer3d-cog-opacity"
      />
      <span className="w-10 text-right tabular-nums">
        {Math.round((layer3d.opacity3d ?? 1) * 100)}%
      </span>
    </label>
  );
}

export function PointCloudLayer3DControls({
  layer3d,
  onChange,
  clippingBox,
  onClippingChange,
}: Layer3DControlsProps & {
  clippingBox: BBox3D | null;
  onClippingChange: (box: BBox3D | null) => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-2">
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-[var(--survey-text-muted)]">
          {t("layer3d.colorMode")}
        </span>
        <select
          className="survey-input"
          value={layer3d.colorMode ?? "elevation"}
          onChange={(e) =>
            onChange({
              colorMode: e.target.value as Layer3DMetadata["colorMode"],
            })
          }
        >
          {(["elevation", "classification", "intensity", "rgb", "single"] as const).map(
            (mode) => (
              <option key={mode} value={mode}>
                {t(`lidar.colorMode.${mode}`)}
              </option>
            ),
          )}
        </select>
      </label>
      <label className="flex items-center gap-2 text-sm">
        <span className="min-w-28 text-[var(--survey-text-muted)]">
          {t("layer3d.pointSize")}
        </span>
        <input
          type="range"
          className="survey-range flex-1"
          min={1}
          max={8}
          value={layer3d.pointSize ?? 2}
          onChange={(e) => onChange({ pointSize: Number(e.target.value) })}
        />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <span className="min-w-28 text-[var(--survey-text-muted)]">
          {t("layer3d.lodBias")}
        </span>
        <input
          type="range"
          className="survey-range flex-1"
          min={-1}
          max={1}
          step={0.1}
          value={layer3d.lodBias ?? 0}
          onChange={(e) => onChange({ lodBias: Number(e.target.value) })}
        />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          className="survey-checkbox"
          checked={layer3d.edlEnabled ?? false}
          onChange={(e) => onChange({ edlEnabled: e.target.checked })}
        />
        <span>{t("layer3d.edl")}</span>
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          className="survey-checkbox"
          checked={clippingBox != null}
          onChange={(e) => {
            if (!e.target.checked) {
              onClippingChange(null);
              onChange({ clippingBox: undefined });
              return;
            }
            const box: BBox3D = clippingBox ?? {
              minX: -180,
              minY: -90,
              minZ: -100,
              maxX: 180,
              maxY: 90,
              maxZ: 5000,
            };
            onClippingChange(box);
            onChange({ clippingBox: box });
          }}
          data-testid="layer3d-clipping-enabled"
        />
        <span>{t("layer3d.clipping")}</span>
      </label>
    </div>
  );
}

export function Layer3DControls(props: Layer3DControlsProps & {
  clippingBox?: BBox3D | null;
  onClippingChange?: (box: BBox3D | null) => void;
}) {
  switch (props.layer.type) {
    case "terrain":
      return <TerrainLayer3DControls {...props} />;
    case "cog-raster":
      return <CogLayer3DControls {...props} />;
    case "pointcloud":
      return (
        <PointCloudLayer3DControls
          {...props}
          clippingBox={props.clippingBox ?? null}
          onClippingChange={props.onClippingChange ?? (() => {})}
        />
      );
    default:
      return null;
  }
}
