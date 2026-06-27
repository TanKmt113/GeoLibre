import type { DemGrid } from "./dem-loader.js";
import { TERRAIN_NODATA } from "./derivatives.js";

export interface ContourLine {
  elevationM: number;
  coordinates: [number, number][];
}

/** Extract simple contour segments at regular elevation intervals. */
export function extractContours(
  grid: DemGrid,
  intervalM: number,
): ContourLine[] {
  const lines: ContourLine[] = [];
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  const { elevations, nodata } = grid;
  for (let i = 0; i < elevations.length; i++) {
    const z = elevations[i]!;
    if (nodata != null && z === nodata) continue;
    if (z < min) min = z;
    if (z > max) max = z;
  }
  if (!Number.isFinite(min) || !Number.isFinite(max)) return lines;

  const start = Math.ceil(min / intervalM) * intervalM;
  for (let level = start; level <= max; level += intervalM) {
    const coords = sampleContourAtLevel(grid, level);
    if (coords.length >= 2) lines.push({ elevationM: level, coordinates: coords });
  }
  return lines;
}

function sampleContourAtLevel(grid: DemGrid, level: number): [number, number][] {
  const coords: [number, number][] = [];
  const { width, height, elevations, originX, originY, resX, resY, nodata } = grid;
  for (let row = 0; row < height - 1; row += 4) {
    for (let col = 0; col < width - 1; col += 4) {
      const i = row * width + col;
      const z = elevations[i]!;
      if (nodata != null && z === nodata) continue;
      if (Math.abs(z - level) <= intervalTolerance(level)) {
        const lng = originX + col * resX;
        const lat = originY - row * resY;
        coords.push([lng, lat]);
      }
    }
  }
  return coords;
}

function intervalTolerance(level: number): number {
  return Math.max(0.25, level * 0.02);
}

export function bandToGrayscaleCanvas(
  band: Float32Array,
  width: number,
  height: number,
  nodata: number | null,
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const image = ctx.createImageData(width, height);
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  for (let i = 0; i < band.length; i++) {
    const v = band[i]!;
    if (nodata != null && v === nodata) continue;
    if (v < min) min = v;
    if (v > max) max = v;
  }
  const span = max - min || 1;
  for (let i = 0; i < band.length; i++) {
    const v = band[i]!;
    if (nodata != null && v === nodata) continue;
    const g = Math.round(((v - min) / span) * 255);
    image.data[i * 4] = g;
    image.data[i * 4 + 1] = g;
    image.data[i * 4 + 2] = g;
    image.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}
