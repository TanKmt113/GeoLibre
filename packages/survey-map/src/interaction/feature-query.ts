import type maplibregl from "maplibre-gl";
import {
  spatialIndex,
  SPATIAL_QUERY_THRESHOLD,
} from "@survey/spatial";

export function queryFeaturesAtPoint(
  map: maplibregl.Map,
  point: maplibregl.PointLike,
  layerIds: string[],
): maplibregl.MapboxGeoJSONFeature[] {
  if (!layerIds.length) return [];
  return map.queryRenderedFeatures(point, {
    layers: layerIds.filter((id) => !!map.getLayer(id)),
  });
}

export function getSurveyLayerIds(map: maplibregl.Map): string[] {
  const style = map.getStyle();
  if (!style?.layers) return [];
  return style.layers
    .filter((l) => l.id.startsWith("survey-layer-"))
    .map((l) => l.id);
}

/** Extract project layer id from a MapLibre layer id (`survey-layer-{id}-...`). */
export function surveyLayerIdFromMapLayer(mapLayerId: string): string | null {
  const match = /^survey-layer-(.+?)(?:-|$)/.exec(mapLayerId);
  return match?.[1] ?? null;
}

/**
 * Hit-test a project layer at a map click.
 * Uses Flatbush when feature count exceeds threshold; otherwise MapLibre query.
 */
export function hitTestFeatureAtPoint(
  map: maplibregl.Map,
  layerId: string,
  lngLat: { lng: number; lat: number },
  point: maplibregl.PointLike,
  tolerancePx = 8,
): string | null {
  const count = spatialIndex.getFeatureCount(layerId);
  if (count > SPATIAL_QUERY_THRESHOLD) {
    return spatialIndex.hitTest(
      layerId,
      [lngLat.lng, lngLat.lat],
      tolerancePx,
      map,
    );
  }

  const prefix = `survey-layer-${layerId}`;
  const mapLayerIds = getSurveyLayerIds(map).filter((id) =>
    id.startsWith(prefix),
  );
  const hits = queryFeaturesAtPoint(map, point, mapLayerIds);
  const hit = hits[0];
  if (!hit) return null;
  return String(hit.id ?? hit.properties?.id ?? "");
}

export { SPATIAL_QUERY_THRESHOLD };
