import type { GeoFeature } from "@survey/core";
import Flatbush from "flatbush";
import type { SnapMode } from "./types.js";

export interface SnapCandidate {
  mode: SnapMode;
  position: [number, number];
  featureId: string;
  vertexIndex?: number;
  segmentIndex?: number;
}

function visitCoordinates(
  geometry: GeoJSON.Geometry,
  visitor: (coord: [number, number], featureId: string, vertexIndex: number) => void,
  featureId: string,
  startIndex = 0,
): number {
  let idx = startIndex;
  const ring = (coords: GeoJSON.Position[]) => {
    for (const c of coords) {
      visitor([c[0]!, c[1]!], featureId, idx++);
    }
  };

  switch (geometry.type) {
    case "Point":
      visitor([geometry.coordinates[0]!, geometry.coordinates[1]!], featureId, idx++);
      break;
    case "MultiPoint":
    case "LineString":
      ring(geometry.coordinates);
      break;
    case "MultiLineString":
      for (const line of geometry.coordinates) ring(line);
      break;
    case "Polygon":
      for (const ringCoords of geometry.coordinates) ring(ringCoords);
      break;
    case "MultiPolygon":
      for (const poly of geometry.coordinates) {
        for (const ringCoords of poly) ring(ringCoords);
      }
      break;
    case "GeometryCollection":
      for (const g of geometry.geometries) {
        idx = visitCoordinates(g, visitor, featureId, idx);
      }
      break;
  }
  return idx;
}

function collectLineSegments(
  geometry: GeoJSON.Geometry,
  featureId: string,
): Array<{ a: [number, number]; b: [number, number]; segmentIndex: number }> {
  const segments: Array<{
    a: [number, number];
    b: [number, number];
    segmentIndex: number;
  }> = [];
  let seg = 0;

  const addLine = (coords: GeoJSON.Position[]) => {
    for (let i = 0; i < coords.length - 1; i++) {
      const a = coords[i] as [number, number];
      const b = coords[i + 1] as [number, number];
      segments.push({ a, b, segmentIndex: seg++ });
    }
  };

  if (geometry.type === "LineString") addLine(geometry.coordinates);
  else if (geometry.type === "MultiLineString") {
    for (const line of geometry.coordinates) addLine(line);
  } else if (geometry.type === "Polygon") {
    for (const ring of geometry.coordinates) addLine(ring);
  }

  void featureId;
  return segments;
}

function distanceM(a: [number, number], b: [number, number], lat: number): number {
  const scaleX = 111_320 * Math.cos((lat * Math.PI) / 180);
  const dx = (a[0] - b[0]) * scaleX;
  const dy = (a[1] - b[1]) * 111_320;
  return Math.hypot(dx, dy);
}

function closestOnSegment(
  p: [number, number],
  a: [number, number],
  b: [number, number],
): [number, number] {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return a;
  let t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return [a[0] + t * dx, a[1] + t * dy];
}

/** Flatbush-backed vertex/endpoint/midpoint index for snap hit-testing. */
export class SnapIndex {
  private candidates: SnapCandidate[] = [];
  private bush: Flatbush | null = null;

  build(features: GeoFeature[]): void {
    const candidates: SnapCandidate[] = [];

    for (const feature of features) {
      if (!feature.geometry) continue;
      const verts: [number, number][] = [];
      visitCoordinates(feature.geometry, (coord) => verts.push(coord), feature.id);

      for (let i = 0; i < verts.length; i++) {
        candidates.push({
          mode: "vertex",
          position: verts[i]!,
          featureId: feature.id,
          vertexIndex: i,
        });
        candidates.push({
          mode: "endpoint",
          position: verts[i]!,
          featureId: feature.id,
          vertexIndex: i,
        });
      }

      const segments = collectLineSegments(feature.geometry, feature.id);
      for (const seg of segments) {
        const mid: [number, number] = [
          (seg.a[0] + seg.b[0]) / 2,
          (seg.a[1] + seg.b[1]) / 2,
        ];
        candidates.push({
          mode: "midpoint",
          position: mid,
          featureId: feature.id,
          segmentIndex: seg.segmentIndex,
        });
        candidates.push({
          mode: "edge",
          position: closestOnSegment(mid, seg.a, seg.b),
          featureId: feature.id,
          segmentIndex: seg.segmentIndex,
        });
      }
    }

    if (!candidates.length) {
      this.candidates = [];
      this.bush = null;
      return;
    }

    const bush = new Flatbush(candidates.length);
    for (const c of candidates) {
      bush.add(c.position[0], c.position[1], c.position[0], c.position[1]);
    }
    bush.finish();
    this.candidates = candidates;
    this.bush = bush;
  }

  query(
    cursor: [number, number],
    toleranceM: number,
    activeModes: SnapMode[],
    excludeFeatureIds: string[] = [],
  ): SnapCandidate[] {
    if (!this.bush) return [];
    const lat = cursor[1];
    const pad = toleranceM / (111_320 * Math.cos((lat * Math.PI) / 180));
    const hits = this.bush.search(
      cursor[0] - pad,
      cursor[1] - pad,
      cursor[0] + pad,
      cursor[1] + pad,
    );

    const out: SnapCandidate[] = [];
    for (const idx of hits) {
      const c = this.candidates[idx];
      if (!c || excludeFeatureIds.includes(c.featureId)) continue;
      if (!activeModes.includes(c.mode)) continue;
      if (distanceM(cursor, c.position, lat) <= toleranceM) out.push(c);
    }
    return out;
  }

  closestEdge(
    cursor: [number, number],
    features: GeoFeature[],
    toleranceM: number,
    excludeFeatureIds: string[] = [],
  ): SnapCandidate | null {
    let best: SnapCandidate | null = null;
    let bestDist = toleranceM;
    const lat = cursor[1];

    for (const feature of features) {
      if (!feature.geometry || excludeFeatureIds.includes(feature.id)) continue;
      for (const seg of collectLineSegments(feature.geometry, feature.id)) {
        const pt = closestOnSegment(cursor, seg.a, seg.b);
        const d = distanceM(cursor, pt, lat);
        if (d < bestDist) {
          bestDist = d;
          best = {
            mode: "edge",
            position: pt,
            featureId: feature.id,
            segmentIndex: seg.segmentIndex,
          };
        }
      }
    }
    return best;
  }
}

export { distanceM, closestOnSegment };
