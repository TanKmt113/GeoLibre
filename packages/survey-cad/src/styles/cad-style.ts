import type { GeometryType, StyleDefinition } from "@survey/core";

/** MapLibre-compatible style for imported CAD layers. */
export function buildCadStyle(
  geometryType: GeometryType | "mixed" | "unknown",
  aciColor?: number,
): StyleDefinition {
  const color = aciToHex(aciColor ?? 5);
  const base: StyleDefinition = { geometryType };

  const addPoint = (): void => {
    base.point = { kind: "circle", color, opacity: 0.9, radius: 6 };
  };
  const addLine = (): void => {
    base.line = { color, opacity: 0.9, width: 2 };
  };
  const addPolygon = (): void => {
    base.polygon = {
      fillColor: color,
      fillOpacity: 0.35,
      strokeColor: color,
      strokeWidth: 1.5,
    };
  };

  if (geometryType === "mixed" || geometryType === "unknown") {
    addPoint();
    addLine();
    addPolygon();
    return base;
  }

  if (geometryType === "Point" || geometryType === "MultiPoint") addPoint();
  if (geometryType === "LineString" || geometryType === "MultiLineString") {
    addLine();
  }
  if (geometryType === "Polygon" || geometryType === "MultiPolygon") {
    addPolygon();
  }

  if (!base.point && !base.line && !base.polygon) addPoint();
  return base;
}

function aciToHex(aci: number): string {
  const palette: Record<number, string> = {
    1: "#ff0000",
    2: "#ffff00",
    3: "#00ff00",
    4: "#00ffff",
    5: "#0000ff",
    6: "#ff00ff",
    7: "#374151",
  };
  return palette[aci] ?? "#2563eb";
}
