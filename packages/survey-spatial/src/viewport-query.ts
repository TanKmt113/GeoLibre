import type { BBox } from "@survey/core";

/** Map viewport bounds as west/south/east/north. */
export function mapViewportBBox(map: {
  getBounds: () => {
    getWest: () => number;
    getSouth: () => number;
    getEast: () => number;
    getNorth: () => number;
  };
}): BBox {
  const b = map.getBounds();
  return [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()];
}

/** Screen-pixel tolerance around a lng/lat point → geographic bbox. */
export function toleranceBBox(
  map: {
    project: (lngLat: { lng: number; lat: number }) => { x: number; y: number };
    unproject: (point: [number, number]) => { lng: number; lat: number };
  },
  point: [number, number],
  tolerancePx: number,
): BBox {
  const projected = map.project({ lng: point[0], lat: point[1] });
  const sw = map.unproject([
    projected.x - tolerancePx,
    projected.y + tolerancePx,
  ]);
  const ne = map.unproject([
    projected.x + tolerancePx,
    projected.y - tolerancePx,
  ]);
  return [
    Math.min(sw.lng, ne.lng),
    Math.min(sw.lat, ne.lat),
    Math.max(sw.lng, ne.lng),
    Math.max(sw.lat, ne.lat),
  ];
}

/** Pick the closest feature id from index candidates. */
export function pickNearestId(
  ids: string[],
  centers: [number, number][],
  indices: number[],
  point: [number, number],
): string | null {
  let bestId: string | null = null;
  let bestDist = Infinity;
  for (const idx of indices) {
    const id = ids[idx];
    const center = centers[idx];
    if (!id || !center) continue;
    const dx = center[0] - point[0];
    const dy = center[1] - point[1];
    const d2 = dx * dx + dy * dy;
    if (d2 < bestDist) {
      bestDist = d2;
      bestId = id;
    }
  }
  return bestId;
}
