import type { DemGrid } from "@survey/terrain";
import { sampleElevation } from "@survey/terrain";

export interface VolumeResult {
  volumeM3: number;
  cutM3: number;
  fillM3: number;
  cellCount: number;
  baseElevationM: number;
}

function pointInRing(
  x: number,
  y: number,
  ring: [number, number][],
): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i]![0];
    const yi = ring[i]![1];
    const xj = ring[j]![0];
    const yj = ring[j]![1];
    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 0) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/** Volume / cut / fill vs a flat reference elevation on a DEM grid. */
export function computeVolumeOnDem(
  grid: DemGrid,
  polygon: [number, number][],
  baseElevationM: number,
): VolumeResult {
  const { width, height, elevations, resX, resY, originX, originY, nodata } =
    grid;
  const cellArea = Math.abs(resX * resY);
  let volumeM3 = 0;
  let cutM3 = 0;
  let fillM3 = 0;
  let cellCount = 0;

  for (let row = 0; row < height; row++) {
    for (let col = 0; col < width; col++) {
      const lng = originX + col * resX;
      const lat = originY - row * resY;
      if (!pointInRing(lng, lat, polygon)) continue;
      const z = elevations[row * width + col]!;
      if (nodata != null && z === nodata) continue;
      const delta = z - baseElevationM;
      const cellVol = delta * cellArea;
      volumeM3 += cellVol;
      if (delta < 0) cutM3 += Math.abs(cellVol);
      else fillM3 += cellVol;
      cellCount++;
    }
  }

  return { volumeM3, cutM3, fillM3, cellCount, baseElevationM };
}

export function meanElevationInPolygon(
  grid: DemGrid,
  polygon: [number, number][],
): number | null {
  const { width, height, elevations, resX, resY, originX, originY, nodata } =
    grid;
  let sum = 0;
  let n = 0;
  for (let row = 0; row < height; row++) {
    for (let col = 0; col < width; col++) {
      const lng = originX + col * resX;
      const lat = originY - row * resY;
      if (!pointInRing(lng, lat, polygon)) continue;
      const z = elevations[row * width + col]!;
      if (nodata != null && z === nodata) continue;
      sum += z;
      n++;
    }
  }
  return n > 0 ? sum / n : null;
}

export function sampleElevationAt(
  grid: DemGrid,
  lngLat: [number, number],
): number | null {
  return sampleElevation(grid, lngLat);
}
