import type { DemGrid } from "../dem-loader.js";
import { lngLatToPixel, sampleElevationAtPixel } from "./grid-utils.js";

export interface LineOfSightResult {
  clear: boolean;
  obstruction?: [number, number, number];
  samples: number;
}

/** Test visibility between two 3D points over the DEM. */
export function computeLineOfSight(
  grid: DemGrid,
  from: [number, number, number],
  to: [number, number, number],
  steps = 128,
): LineOfSightResult {
  const a = lngLatToPixel(grid, from[0], from[1]);
  const b = lngLatToPixel(grid, to[0], to[1]);
  if (!a || !b) return { clear: false, samples: 0 };

  for (let s = 1; s < steps; s++) {
    const t = s / steps;
    const col = a.col + (b.col - a.col) * t;
    const row = a.row + (b.row - a.row) * t;
    const terrainZ = sampleElevationAtPixel(grid, col, row);
    if (terrainZ == null) continue;
    const lineZ = from[2] + (to[2] - from[2]) * t;
    if (terrainZ > lineZ + 0.25) {
      const lng = grid.originX + col * grid.resX;
      const lat = grid.originY - row * grid.resY;
      return {
        clear: false,
        obstruction: [lng, lat, terrainZ],
        samples: s,
      };
    }
  }

  return { clear: true, samples: steps };
}
