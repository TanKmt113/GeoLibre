import type { DemGrid } from "../dem-loader.js";

const DEG2M = 111_320;

export function lngLatToPixel(
  grid: DemGrid,
  lng: number,
  lat: number,
): { col: number; row: number } | null {
  const col = (lng - grid.originX) / grid.resX;
  const row = (grid.originY - lat) / grid.resY;
  if (col < 0 || row < 0 || col >= grid.width - 1 || row >= grid.height - 1) {
    return null;
  }
  return { col, row };
}

export function pixelToLngLat(
  grid: DemGrid,
  col: number,
  row: number,
): [number, number] {
  const lng = grid.originX + col * grid.resX;
  const lat = grid.originY - row * grid.resY;
  return [lng, lat];
}

export function sampleElevationAtPixel(
  grid: DemGrid,
  col: number,
  row: number,
): number | null {
  const { width, elevations, nodata } = grid;
  const c0 = Math.floor(col);
  const r0 = Math.floor(row);
  const c1 = c0 + 1;
  const r1 = r0 + 1;
  if (c0 < 0 || r0 < 0 || c1 >= width || r1 >= grid.height) return null;
  const tx = col - c0;
  const ty = row - r0;
  const z00 = elevations[r0 * width + c0]!;
  const z10 = elevations[r0 * width + c1]!;
  const z01 = elevations[r1 * width + c0]!;
  const z11 = elevations[r1 * width + c1]!;
  const vals = [z00, z10, z01, z11];
  if (nodata != null && vals.some((v) => v === nodata)) return null;
  return (
    z00 * (1 - tx) * (1 - ty) +
    z10 * tx * (1 - ty) +
    z01 * (1 - tx) * ty +
    z11 * tx * ty
  );
}

export function cellDistanceM(
  grid: DemGrid,
  rowA: number,
  colA: number,
  rowB: number,
  colB: number,
): number {
  const [lngA, latA] = pixelToLngLat(grid, colA, rowA);
  const [lngB, latB] = pixelToLngLat(grid, colB, rowB);
  const dx = (lngB - lngA) * DEG2M * Math.cos(((latA + latB) / 2) * (Math.PI / 180));
  const dy = (latB - latA) * DEG2M;
  return Math.hypot(dx, dy);
}

export function serializeDemGrid(grid: DemGrid) {
  return {
    width: grid.width,
    height: grid.height,
    originX: grid.originX,
    originY: grid.originY,
    resX: grid.resX,
    resY: grid.resY,
    nodata: grid.nodata,
    bounds: grid.bounds,
    elevations: grid.elevations,
  };
}

export type SerializedDemGrid = ReturnType<typeof serializeDemGrid>;

export function maskToRgba(
  mask: Uint8Array,
  width: number,
  height: number,
  rgb: [number, number, number] = [60, 220, 100],
): Uint8Array {
  const rgba = new Uint8Array(width * height * 4);
  for (let i = 0; i < mask.length; i++) {
    if (!mask[i]) continue;
    rgba[i * 4] = rgb[0]!;
    rgba[i * 4 + 1] = rgb[1]!;
    rgba[i * 4 + 2] = rgb[2]!;
    rgba[i * 4 + 3] = 170;
  }
  return rgba;
}
