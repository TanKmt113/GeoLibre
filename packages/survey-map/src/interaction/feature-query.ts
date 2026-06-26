import type maplibregl from "maplibre-gl";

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
