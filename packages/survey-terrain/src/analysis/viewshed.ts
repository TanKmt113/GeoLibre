import type { DemGrid } from "../dem-loader.js";
import {
  cellDistanceM,
  lngLatToPixel,
  pixelToLngLat,
  sampleElevationAtPixel,
} from "./grid-utils.js";

export interface ViewshedResult {
  visible: Uint8Array;
  width: number;
  height: number;
  bounds: [number, number, number, number];
}

function isVisibleAlongLine(
  grid: DemGrid,
  oRow: number,
  oCol: number,
  oElev: number,
  tRow: number,
  tCol: number,
  tElev: number,
): boolean {
  const steps = Math.max(Math.abs(tRow - oRow), Math.abs(tCol - oCol));
  if (steps === 0) return true;
  for (let s = 1; s < steps; s++) {
    const r = oRow + ((tRow - oRow) * s) / steps;
    const c = oCol + ((tCol - oCol) * s) / steps;
    const terrainZ = sampleElevationAtPixel(grid, c, r);
    if (terrainZ == null) return false;
    const lineZ = oElev + ((tElev - oElev) * s) / steps;
    if (terrainZ > lineZ + 0.5) return false;
  }
  return true;
}

/** Grid viewshed from an observer [lng, lat, elevM]. */
export function computeViewshed(
  grid: DemGrid,
  observer: [number, number, number],
  radiusM: number,
  onProgress?: (percent: number) => void,
  isCancelled?: () => boolean,
): ViewshedResult {
  const { width, height } = grid;
  const visible = new Uint8Array(width * height);
  const px = lngLatToPixel(grid, observer[0], observer[1]);
  if (!px) {
    return { visible, width, height, bounds: grid.bounds };
  }

  const oRow = px.row;
  const oCol = px.col;
  const ground = sampleElevationAtPixel(grid, oCol, oRow) ?? observer[2];
  const eyeElev = observer[2] > ground + 1 ? observer[2] : ground + 1.7;

  const total = width * height;
  let done = 0;

  for (let row = 0; row < height; row++) {
    if (isCancelled?.()) break;
    for (let col = 0; col < width; col++) {
      const i = row * width + col;
      if (cellDistanceM(grid, oRow, oCol, row, col) > radiusM) continue;
      const targetZ = sampleElevationAtPixel(grid, col, row);
      if (targetZ == null) continue;
      if (isVisibleAlongLine(grid, oRow, oCol, eyeElev, row, col, targetZ)) {
        visible[i] = 1;
      }
      done++;
    }
    if (onProgress && row % 4 === 0) {
      onProgress(Math.min(99, Math.round((done / total) * 100)));
    }
  }

  onProgress?.(100);
  return { visible, width, height, bounds: grid.bounds };
}

export function viewshedToLngLatBounds(
  grid: DemGrid,
): [number, number, number, number] {
  return grid.bounds;
}

export function pixelCenterLngLat(
  grid: DemGrid,
  col: number,
  row: number,
): [number, number] {
  return pixelToLngLat(grid, col + 0.5, row + 0.5);
}
