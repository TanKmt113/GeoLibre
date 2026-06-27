import { DxfTextBuilder, fmtNum } from "./dxf-text.js";

export function writeFeatureEntities(
  features: GeoJSON.Feature[],
  layerName = "0",
): DxfTextBuilder {
  const out = new DxfTextBuilder();
  for (const f of features) {
    const layer = String(f.properties?.cadLayer ?? layerName);
    writeGeometry(out, f.geometry, layer);
  }
  return out;
}

function writeGeometry(
  out: DxfTextBuilder,
  geometry: GeoJSON.Geometry | null,
  layer: string,
): void {
  if (!geometry) return;
  switch (geometry.type) {
    case "Point":
      writePoint(out, geometry.coordinates, layer);
      break;
    case "MultiPoint":
      for (const c of geometry.coordinates) writePoint(out, c, layer);
      break;
    case "LineString":
      writeLineString(out, geometry.coordinates, layer, false);
      break;
    case "MultiLineString":
      for (const line of geometry.coordinates) {
        writeLineString(out, line, layer, false);
      }
      break;
    case "Polygon":
      for (const ring of geometry.coordinates) {
        writeLineString(out, ring, layer, true);
      }
      break;
    case "MultiPolygon":
      for (const poly of geometry.coordinates) {
        for (const ring of poly) writeLineString(out, ring, layer, true);
      }
      break;
    default:
      break;
  }
}

function writePoint(
  out: DxfTextBuilder,
  coord: GeoJSON.Position,
  layer: string,
): void {
  const [x, y] = coord;
  out.pair(0, "POINT").pair(8, layer).pair(10, fmtNum(x)).pair(20, fmtNum(y));
}

function writeLineString(
  out: DxfTextBuilder,
  coords: GeoJSON.Position[],
  layer: string,
  closed: boolean,
): void {
  if (coords.length < 2) return;
  const ring = closed && coords.length >= 3 ? closeRing(coords) : coords;
  if (ring.length === 2) {
    out
      .pair(0, "LINE")
      .pair(8, layer)
      .pair(10, fmtNum(ring[0]![0]))
      .pair(20, fmtNum(ring[0]![1]))
      .pair(11, fmtNum(ring[1]![0]))
      .pair(21, fmtNum(ring[1]![1]));
    return;
  }

  out.pair(0, "LWPOLYLINE").pair(8, layer).pair(90, ring.length).pair(70, closed ? 1 : 0);
  for (const [x, y] of ring) {
    out.pair(10, fmtNum(x)).pair(20, fmtNum(y));
  }
}

function closeRing(coords: GeoJSON.Position[]): GeoJSON.Position[] {
  const first = coords[0]!;
  const last = coords[coords.length - 1]!;
  if (first[0] === last[0] && first[1] === last[1]) return coords;
  return [...coords, first];
}
