import type maplibregl from "maplibre-gl";
import type { LightingOptions } from "./types.js";

type FogCapableMap = maplibregl.Map & {
  setFog?: (fog?: { color: string; range: [number, number] }) => void;
  setSky?: (sky: Record<string, string | number>) => void;
};

export function applySceneLighting(
  map: maplibregl.Map,
  enabled: boolean,
  _options?: LightingOptions,
): void {
  if (!map.isStyleLoaded()) return;
  const light = map.getLight();
  if (!light) return;
  map.setLight({
    ...light,
    intensity: enabled ? 0.6 : 0.2,
  } as maplibregl.LightSpecification);
}

/** MapLibre uses `setSky` fog props; Mapbox GL JS uses `setFog`. */
export function applySceneFog(
  map: maplibregl.Map,
  enabled: boolean,
  density = 0.4,
): void {
  if (!map.isStyleLoaded()) return;
  const fogMap = map as FogCapableMap;
  const blend = Math.min(1, Math.max(0, density));

  if (typeof fogMap.setFog === "function") {
    if (enabled) {
      fogMap.setFog({ color: "rgb(186, 210, 235)", range: [1, 8] });
    } else {
      fogMap.setFog(undefined);
    }
    return;
  }

  if (typeof fogMap.setSky !== "function") return;

  if (enabled) {
    fogMap.setSky({
      "sky-color": "rgb(186, 210, 235)",
      "fog-color": "rgb(186, 210, 235)",
      "fog-ground-blend": blend,
      "atmosphere-blend": 0.6,
    });
  } else {
    fogMap.setSky({
      "fog-ground-blend": 0,
      "atmosphere-blend": 0,
    });
  }
}
