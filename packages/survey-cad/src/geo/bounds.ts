import type { GeoFeature } from "@survey/core";

export function calculateBounds(
  features: GeoFeature[],
): [number, number, number, number] | null {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const f of features) {
    walkCoords(f.geometry, (x, y) => {
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    });
  }

  if (!Number.isFinite(minX)) return null;
  return [minX, minY, maxX, maxY];
}

function walkCoords(
  geometry: GeoJSON.Geometry | null,
  fn: (x: number, y: number) => void,
): void {
  if (!geometry) return;
  switch (geometry.type) {
    case "Point":
      fn(geometry.coordinates[0], geometry.coordinates[1]);
      break;
    case "LineString":
      for (const c of geometry.coordinates) fn(c[0], c[1]);
      break;
    case "Polygon":
      for (const ring of geometry.coordinates) {
        for (const c of ring) fn(c[0], c[1]);
      }
      break;
    case "MultiPoint":
      for (const c of geometry.coordinates) fn(c[0], c[1]);
      break;
    case "MultiLineString":
      for (const line of geometry.coordinates) {
        for (const c of line) fn(c[0], c[1]);
      }
      break;
    case "MultiPolygon":
      for (const poly of geometry.coordinates) {
        for (const ring of poly) {
          for (const c of ring) fn(c[0], c[1]);
        }
      }
      break;
    default:
      break;
  }
}
