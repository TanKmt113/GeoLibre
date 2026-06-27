import type { DemGrid } from "./dem-loader.js";

function lngLatToPixel(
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

function sampleAt(grid: DemGrid, col: number, row: number): number | null {
  const { width, elevations, nodata } = grid;
  const c0 = Math.floor(col);
  const r0 = Math.floor(row);
  const c1 = c0 + 1;
  const r1 = r0 + 1;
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

export function sampleElevation(
  grid: DemGrid,
  lngLat: [number, number],
): number | null {
  const px = lngLatToPixel(grid, lngLat[0], lngLat[1]);
  if (!px) return null;
  return sampleAt(grid, px.col, px.row);
}
