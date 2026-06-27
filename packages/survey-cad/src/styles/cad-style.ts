import type { GeometryType, StyleDefinition } from "@survey/core";
import { cadColorToHex } from "./cad-color.js";

export interface CadStyleOptions {
  /** When false, polygons render as outlines only (no fill). */
  polygonFill?: boolean;
  /** Show MapLibre labels from the `label` feature property. */
  textLabels?: boolean;
  /** Used when the layer table has no color entry. */
  layerName?: string;
}

/** MapLibre-compatible style for imported CAD layers. */
export function buildCadStyle(
  geometryType: GeometryType | "mixed" | "unknown",
  aciColor?: number,
  options: CadStyleOptions = {},
): StyleDefinition {
  const {
    polygonFill = true,
    textLabels = false,
    layerName,
  } = options;
  const color = cadColorToHex(aciColor, layerName);
  const base: StyleDefinition = { geometryType };

  const addPoint = (): void => {
    base.point = {
      kind: "circle",
      color,
      opacity: 1,
      radius: textLabels ? 0 : 6,
    };
  };
  const addLine = (): void => {
    base.line = { color, opacity: 1, width: 2.5 };
  };
  const addPolygon = (): void => {
    base.polygon = {
      fillColor: color,
      fillOpacity: polygonFill ? 0.2 : 0,
      strokeColor: color,
      strokeWidth: 1.5,
    };
  };

  if (geometryType === "mixed" || geometryType === "unknown") {
    addPoint();
    addLine();
    addPolygon();
  } else {
    if (geometryType === "Point" || geometryType === "MultiPoint") addPoint();
    if (geometryType === "LineString" || geometryType === "MultiLineString") {
      addLine();
    }
    if (geometryType === "Polygon" || geometryType === "MultiPolygon") {
      addPolygon();
    }
    if (!base.point && !base.line && !base.polygon) addPoint();
  }

  if (textLabels) {
    base.label = {
      enabled: true,
      attributeKey: "label",
      fontSize: 12,
      color,
    };
  }

  return base;
}

export { cadColorToHex, aciToHex, layerNameToColor, ensureMapVisibleColor } from "./cad-color.js";
