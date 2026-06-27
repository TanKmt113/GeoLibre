import type { DemGrid } from "../dem-loader.js";
import { lngLatToPixel } from "./grid-utils.js";

const NEIGHBORS: Array<[number, number]> = [
  [0, 1],
  [1, 1],
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, -1],
  [-1, 0],
  [-1, 1],
];

function elevationAt(
  grid: DemGrid,
  row: number,
  col: number,
): number | null {
  const { width, height, elevations, nodata } = grid;
  if (row < 0 || col < 0 || row >= height || col >= width) return null;
  const v = elevations[row * width + col]!;
  if (nodata != null && v === nodata) return null;
  return v;
}

/** D8 flow-direction grid (values 0–7, -1 for pit). */
export function computeFlowDirection(grid: DemGrid): Int8Array {
  const { width, height } = grid;
  const flow = new Int8Array(width * height).fill(-1);

  for (let row = 0; row < height; row++) {
    for (let col = 0; col < width; col++) {
      const i = row * width + col;
      const z = elevationAt(grid, row, col);
      if (z == null) continue;
      let bestDir = -1;
      let bestDrop = 0;
      for (let d = 0; d < NEIGHBORS.length; d++) {
        const [dc, dr] = NEIGHBORS[d]!;
        const nz = elevationAt(grid, row + dr, col + dc);
        if (nz == null) continue;
        const drop = z - nz;
        if (drop > bestDrop) {
          bestDrop = drop;
          bestDir = d;
        }
      }
      flow[i] = bestDir;
    }
  }
  return flow;
}

/** Upslope mask draining to pour point (D8 reverse trace). */
export function computeWatershed(
  grid: DemGrid,
  pourPoint: [number, number],
  onProgress?: (percent: number) => void,
  isCancelled?: () => boolean,
): Uint8Array {
  const { width, height } = grid;
  const mask = new Uint8Array(width * height);
  const px = lngLatToPixel(grid, pourPoint[0], pourPoint[1]);
  if (!px) return mask;

  const flow = computeFlowDirection(grid);
  const pourRow = Math.round(px.row);
  const pourCol = Math.round(px.col);
  const pourIdx = pourRow * width + pourCol;
  mask[pourIdx] = 1;

  const total = width * height;
  for (let row = 0; row < height; row++) {
    if (isCancelled?.()) break;
    for (let col = 0; col < width; col++) {
      const start = row * width + col;
      if (flow[start]! < 0) continue;
      let r = row;
      let c = col;
      const guard = width * height;
      for (let step = 0; step < guard; step++) {
        const dir = flow[r * width + c]!;
        if (dir < 0) break;
        const [dc, dr] = NEIGHBORS[dir]!;
        r += dr;
        c += dc;
        if (r < 0 || c < 0 || r >= height || c >= width) break;
        if (r === pourRow && c === pourCol) {
          mask[start] = 1;
          break;
        }
      }
    }
    if (onProgress && row % 4 === 0) {
      onProgress(Math.min(99, Math.round(((row + 1) / height) * 100)));
    }
  }

  onProgress?.(100);
  return mask;
}
