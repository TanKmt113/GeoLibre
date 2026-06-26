import type maplibregl from "maplibre-gl";
import type { GeoFeature } from "@survey/core";

interface FeaturePopupProps {
  feature: GeoFeature;
  lngLat: maplibregl.LngLat;
}

export function FeaturePopup({ feature, lngLat }: FeaturePopupProps) {
  const entries = Object.entries(feature.properties).slice(0, 8);
  return (
    <div
      className="pointer-events-none absolute z-20 max-w-xs rounded border border-[var(--survey-border)] bg-[var(--survey-panel)] p-2 text-xs shadow-lg"
      data-testid="feature-popup"
    >
      <div className="mb-1 font-medium">
        {lngLat.lng.toFixed(5)}, {lngLat.lat.toFixed(5)}
      </div>
      <dl>
        {entries.map(([k, v]) => (
          <div key={k} className="flex gap-2">
            <dt className="text-[var(--survey-text-muted)]">{k}</dt>
            <dd>{String(v)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
