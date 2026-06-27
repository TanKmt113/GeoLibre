import type maplibregl from "maplibre-gl";
import type { SnapGuide } from "@survey/snap";

const SOURCE_ID = "survey-snap-guides";

export function syncSnapOverlay(
  map: maplibregl.Map,
  guides: SnapGuide[],
): void {
  const features = guides.map((g, i) => ({
    type: "Feature" as const,
    properties: { label: g.label ?? "", kind: g.type, index: i },
    geometry: g.geometry,
  }));
  const data: GeoJSON.FeatureCollection = { type: "FeatureCollection", features };

  const existing = map.getSource(SOURCE_ID) as maplibregl.GeoJSONSource | undefined;
  if (existing) {
    existing.setData(data);
    return;
  }

  map.addSource(SOURCE_ID, { type: "geojson", data });
  map.addLayer({
    id: `${SOURCE_ID}-point`,
    type: "circle",
    source: SOURCE_ID,
    filter: ["==", ["get", "kind"], "point"],
    paint: {
      "circle-radius": 7,
      "circle-color": "#ef4444",
      "circle-stroke-width": 2,
      "circle-stroke-color": "#fff",
    },
  });
  map.addLayer({
    id: `${SOURCE_ID}-line`,
    type: "line",
    source: SOURCE_ID,
    filter: ["==", ["get", "kind"], "line"],
    paint: {
      "line-color": "#ef4444",
      "line-width": 1,
      "line-dasharray": [4, 2],
    },
  });
}

export function clearSnapOverlay(map: maplibregl.Map): void {
  for (const id of [`${SOURCE_ID}-point`, `${SOURCE_ID}-line`]) {
    if (map.getLayer(id)) map.removeLayer(id);
  }
  if (map.getSource(SOURCE_ID)) map.removeSource(SOURCE_ID);
}
