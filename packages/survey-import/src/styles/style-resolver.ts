import type { GeometryType, StyleDefinition } from "@survey/core";
import { paletteColor } from "./palette.js";

export class StyleResolver {
  createDefault(
    geometryType: GeometryType | "mixed" | "unknown",
    layerIndex: number,
    labelKey?: string,
  ): StyleDefinition {
    const color = paletteColor(layerIndex);
    const base: StyleDefinition = { geometryType };

    if (
      geometryType === "Point" ||
      geometryType === "MultiPoint" ||
      geometryType === "unknown" ||
      geometryType === "mixed"
    ) {
      base.point = { kind: "circle", color, opacity: 0.9, radius: 6 };
      if (labelKey) {
        base.label = {
          enabled: true,
          attributeKey: labelKey,
          fontSize: 12,
          color: "#111827",
        };
      }
    }
    if (
      geometryType === "LineString" ||
      geometryType === "MultiLineString" ||
      geometryType === "mixed"
    ) {
      base.line = { color, opacity: 0.9, width: 2 };
    }
    if (
      geometryType === "Polygon" ||
      geometryType === "MultiPolygon" ||
      geometryType === "mixed"
    ) {
      base.polygon = {
        fillColor: color,
        fillOpacity: 0.4,
        strokeColor: color,
        strokeWidth: 1.5,
      };
    }

    if (!base.point && !base.line && !base.polygon) {
      base.point = { kind: "circle", color, opacity: 0.9, radius: 6 };
    }

    return base;
  }

  applyPatch(
    style: StyleDefinition,
    patch: Partial<StyleDefinition>,
  ): StyleDefinition {
    return {
      ...style,
      ...patch,
      point: patch.point ? { ...style.point, ...patch.point } : style.point,
      line: patch.line ? { ...style.line, ...patch.line } : style.line,
      polygon: patch.polygon
        ? { ...style.polygon, ...patch.polygon }
        : style.polygon,
      label: patch.label ? { ...style.label, ...patch.label } : style.label,
    };
  }
}
