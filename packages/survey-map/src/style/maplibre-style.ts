import type { StyleDefinition } from "@survey/core";
import type { LayerSpecification } from "maplibre-gl";

export function toMapLibreLayers(
  layerId: string,
  style: StyleDefinition,
): LayerSpecification[] {
  const sourceId = `survey-source-${layerId}`;
  const layers: LayerSpecification[] = [];

  if (style.polygon) {
    layers.push({
      id: `survey-layer-${layerId}-fill`,
      type: "fill",
      source: sourceId,
      paint: {
        "fill-color": style.polygon.fillColor,
        "fill-opacity": style.polygon.fillOpacity,
      },
    });
    layers.push({
      id: `survey-layer-${layerId}-outline`,
      type: "line",
      source: sourceId,
      paint: {
        "line-color": style.polygon.strokeColor,
        "line-width": style.polygon.strokeWidth,
      },
    });
  }

  if (style.line) {
    layers.push({
      id: `survey-layer-${layerId}-line`,
      type: "line",
      source: sourceId,
      paint: {
        "line-color": style.line.color,
        "line-opacity": style.line.opacity,
        "line-width": style.line.width,
      },
    });
  }

  if (style.point) {
    layers.push({
      id: `survey-layer-${layerId}-circle`,
      type: "circle",
      source: sourceId,
      paint: {
        "circle-color": style.point.color,
        "circle-opacity": style.point.opacity,
        "circle-radius": style.point.radius,
      },
    });
  }

  if (!layers.length && style.point) {
    layers.push({
      id: `survey-layer-${layerId}-circle`,
      type: "circle",
      source: sourceId,
      paint: {
        "circle-color": style.point.color,
        "circle-radius": style.point.radius,
      },
    });
  }

  return layers;
}
