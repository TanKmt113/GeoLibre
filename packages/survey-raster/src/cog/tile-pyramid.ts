export const DEFAULT_TILE_SIZE = 256;

export function tileCount(axisLength: number, tileSize = DEFAULT_TILE_SIZE): number {
  return Math.max(1, Math.ceil(axisLength / tileSize));
}

export function pickOverviewIndex(
  overviewCount: number,
  imageWidth: number,
  imageHeight: number,
  z: number,
): number {
  if (overviewCount <= 0) return 0;
  const maxDim = Math.max(imageWidth, imageHeight);
  const desired = maxDim / 2 ** Math.max(0, z);
  let best = 0;
  let bestDiff = Number.POSITIVE_INFINITY;
  for (let i = 0; i < overviewCount; i++) {
    const scale = 2 ** i;
    const dim = maxDim / scale;
    const diff = Math.abs(dim - desired);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = i;
    }
  }
  return best;
}

export function computeTileWindow(
  imageWidth: number,
  imageHeight: number,
  tileX: number,
  tileY: number,
  tileSize = DEFAULT_TILE_SIZE,
): {
  window: [number, number, number, number];
  outWidth: number;
  outHeight: number;
} {
  const minX = tileX * tileSize;
  const minY = tileY * tileSize;
  const maxX = Math.min(imageWidth, minX + tileSize);
  const maxY = Math.min(imageHeight, minY + tileSize);
  return {
    window: [minX, minY, maxX, maxY],
    outWidth: Math.max(1, maxX - minX),
    outHeight: Math.max(1, maxY - minY),
  };
}

export function rasterTileCacheKey(
  sourceId: string,
  z: number,
  x: number,
  y: number,
): string {
  return `raster:${sourceId}:${z}/${x}/${y}`;
}
