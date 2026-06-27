import type { IEntity, IDxf } from "dxf-parser";
import type { GeoFeature } from "@survey/core";
import type { CadEntityMetadata, ImportWarning } from "../types.js";
import { expandBlockInserts } from "./block-expander.js";

const SUPPORTED = new Set([
  "POINT",
  "LINE",
  "LWPOLYLINE",
  "POLYLINE",
  "CIRCLE",
  "ARC",
  "TEXT",
  "MTEXT",
  "INSERT",
  "DIMENSION",
  "SOLID",
]);

const UNSUPPORTED_WARN = new Set(["HATCH", "SPLINE", "ELLIPSE", "3DFACE"]);

export interface MapDxfOptions {
  expandBlocks?: boolean;
}

export interface MapDxfResult {
  features: GeoFeature[];
  warnings: ImportWarning[];
}

export function mapDxfToFeatures(
  dxf: IDxf,
  options: MapDxfOptions = {},
): MapDxfResult {
  const warnings: ImportWarning[] = [];
  const { entities, warnings: blockWarnings } = expandBlockInserts(
    dxf.entities ?? [],
    dxf.blocks ?? {},
    options,
  );
  warnings.push(...blockWarnings);

  const features: GeoFeature[] = [];

  for (const entity of entities) {
    if (UNSUPPORTED_WARN.has(entity.type)) {
      warnings.push({
        code: "UNSUPPORTED_ENTITY",
        entityType: entity.type,
        message: `Entity type ${entity.type} skipped`,
      });
      continue;
    }
    if (!SUPPORTED.has(entity.type) && entity.type !== "VERTEX") {
      warnings.push({
        code: "UNKNOWN_ENTITY",
        entityType: entity.type,
        message: `Unknown entity type ${entity.type} skipped`,
      });
      continue;
    }

    const mapped = mapEntity(entity);
    if (!mapped) continue;
    for (const f of mapped) features.push(f);
  }

  return { features, warnings };
}

function mapEntity(entity: IEntity): GeoFeature[] | null {
  const cadMeta = toCadMeta(entity);
  const layerName = entity.layer ?? "0";
  const baseProps = {
    cadLayer: layerName,
    _cad: cadMeta,
  };

  switch (entity.type) {
    case "POINT": {
      const e = entity as { position: { x: number; y: number } };
      return [feature("Point", [e.position.x, e.position.y], baseProps)];
    }
    case "LINE": {
      const e = entity as { vertices: Array<{ x: number; y: number }> };
      if (e.vertices.length < 2) return null;
      return [
        feature(
          "LineString",
          e.vertices.map((v) => [v.x, v.y]),
          baseProps,
        ),
      ];
    }
    case "LWPOLYLINE":
    case "POLYLINE": {
      const e = entity as {
        vertices: Array<{ x: number; y: number }>;
        shape?: boolean;
      };
      const ring = e.vertices.map((v) => [v.x, v.y] as [number, number]);
      if (ring.length < 2) return null;
      const closed = e.shape || dist(ring[0], ring[ring.length - 1]) < 1e-9;
      if (closed && ring.length >= 3) {
        const coords = [...ring];
        if (dist(coords[0], coords[coords.length - 1]) > 1e-9) {
          coords.push(coords[0]);
        }
        return [feature("Polygon", [coords], baseProps)];
      }
      return [feature("LineString", ring, baseProps)];
    }
    case "CIRCLE": {
      const e = entity as { center: { x: number; y: number }; radius: number };
      const ring = circleRing(e.center.x, e.center.y, e.radius, 32);
      return [feature("Polygon", [ring], baseProps)];
    }
    case "ARC": {
      const e = entity as {
        center: { x: number; y: number };
        radius: number;
        startAngle: number;
        endAngle: number;
      };
      const arc = arcLine(e.center.x, e.center.y, e.radius, e.startAngle, e.endAngle);
      return [feature("LineString", arc, baseProps)];
    }
    case "TEXT":
    case "MTEXT": {
      const e = entity as {
        startPoint?: { x: number; y: number };
        position?: { x: number; y: number };
        text?: string;
        rotation?: number;
      };
      const p = e.startPoint ?? e.position;
      if (!p) return null;
      return [
        feature("Point", [p.x, p.y], {
          ...baseProps,
          label: e.text ?? "",
          rotation: e.rotation ?? 0,
        }),
      ];
    }
    case "INSERT": {
      const e = entity as {
        position: { x: number; y: number };
        name: string;
        rotation?: number;
        xScale?: number;
        yScale?: number;
      };
      return [
        feature("Point", [e.position.x, e.position.y], {
          ...baseProps,
          blockName: e.name,
          rotation: e.rotation ?? 0,
          scaleX: e.xScale ?? 1,
          scaleY: e.yScale ?? 1,
        }),
      ];
    }
    case "DIMENSION": {
      const e = entity as {
        anchorPoint?: { x: number; y: number };
        middleOfText?: { x: number; y: number };
      };
      const p = e.middleOfText ?? e.anchorPoint;
      if (!p) return null;
      return [feature("Point", [p.x, p.y], { ...baseProps, entityType: "DIMENSION" })];
    }
    default:
      return null;
  }
}

function toCadMeta(entity: IEntity): CadEntityMetadata {
  const meta: CadEntityMetadata = {
    entityType: entity.type,
    handle: entity.handle != null ? String(entity.handle) : undefined,
  };
  if (entity.type === "TEXT" || entity.type === "MTEXT") {
    const e = entity as { text?: string };
    if (e.text) meta.text = e.text;
  }
  return meta;
}

function feature(
  type: GeoJSON.Geometry["type"],
  coords: unknown,
  properties: Record<string, unknown>,
): GeoFeature {
  const geometry =
    type === "Point"
      ? ({ type: "Point", coordinates: coords } as GeoJSON.Point)
      : type === "LineString"
        ? ({ type: "LineString", coordinates: coords } as GeoJSON.LineString)
        : ({ type: "Polygon", coordinates: coords } as GeoJSON.Polygon);

  return {
    id: crypto.randomUUID(),
    type: "Feature",
    geometry,
    properties,
    layerId: "",
  };
}

function dist(a: [number, number], b: [number, number]): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

function circleRing(cx: number, cy: number, r: number, segments: number): [number, number][] {
  const ring: [number, number][] = [];
  for (let i = 0; i <= segments; i++) {
    const t = (i / segments) * Math.PI * 2;
    ring.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]);
  }
  return ring;
}

function arcLine(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number,
  segments = 16,
): [number, number][] {
  const start = (startDeg * Math.PI) / 180;
  let end = (endDeg * Math.PI) / 180;
  if (end < start) end += Math.PI * 2;
  const pts: [number, number][] = [];
  for (let i = 0; i <= segments; i++) {
    const t = start + ((end - start) * i) / segments;
    pts.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]);
  }
  return pts;
}
