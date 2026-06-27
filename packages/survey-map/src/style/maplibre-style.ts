import type { StyleDefinition } from "@survey/core";
import type { FilterSpecification, LayerSpecification } from "maplibre-gl";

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
      filter: ["==", ["geometry-type"], "Polygon"],
      paint: {
        "fill-color": style.polygon.fillColor,
        "fill-opacity": style.polygon.fillOpacity,
      },
    });
    layers.push({
      id: `survey-layer-${layerId}-outline`,
      type: "line",
      source: sourceId,
      filter: ["==", ["geometry-type"], "Polygon"],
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
      filter: [
        "in",
        ["geometry-type"],
        ["literal", ["LineString", "MultiLineString"]],
      ],
      paint: {
        "line-color": style.line.color,
        "line-opacity": style.line.opacity,
        "line-width": style.line.width,
      },
    });
  }

  if (style.point) {
    const labelKey = style.label?.enabled ? style.label.attributeKey : null;
    const pointFilter: FilterSpecification = labelKey
      ? [
          "all",
          ["==", ["geometry-type"], "Point"],
          [
            "!",
            [
              "all",
              ["has", labelKey],
              ["!=", ["get", labelKey], ""],
            ],
          ],
        ]
      : ["==", ["geometry-type"], "Point"];

    layers.push({
      id: `survey-layer-${layerId}-circle`,
      type: "circle",
      source: sourceId,
      filter: pointFilter,
      paint: {
        "circle-color": style.point.color,
        "circle-opacity": style.point.opacity,
        "circle-radius": style.point.radius,
      },
    });
  }

  if (style.label?.enabled) {
    const key = style.label.attributeKey;
    layers.push({
      id: `survey-layer-${layerId}-cad-labels`,
      type: "symbol",
      source: sourceId,
      filter: [
        "all",
        ["==", ["geometry-type"], "Point"],
        ["has", key],
        ["!=", ["get", key], ""],
      ],
      layout: {
        "text-field": ["to-string", ["get", key]],
        "text-size": style.label.fontSize,
        "text-rotate": ["coalesce", ["get", "rotation"], 0],
        "text-allow-overlap": true,
        "text-ignore-placement": true,
        "text-rotation-alignment": "map",
      },
      paint: {
        "text-color": style.label.color,
        "text-halo-color": "#ffffff",
        "text-halo-width": 1.2,
      },
    });
  }

  return layers;
}
