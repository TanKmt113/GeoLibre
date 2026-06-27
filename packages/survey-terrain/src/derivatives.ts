import type { DemGrid } from "./dem-loader.js";

export const TERRAIN_NODATA = -9999;
const DEG = Math.PI / 180;

function isNoData(v: number, nodata: number | null): boolean {
  return !Number.isFinite(v) || (nodata != null && v === nodata);
}

function fillWindow(
  band: Float32Array,
  width: number,
  height: number,
  row: number,
  col: number,
  nodata: number | null,
  win: number[],
): boolean {
  let k = 0;
  for (let dr = -1; dr <= 1; dr++) {
    const r = Math.min(height - 1, Math.max(0, row + dr));
    for (let dc = -1; dc <= 1; dc++) {
      const c = Math.min(width - 1, Math.max(0, col + dc));
      const v = band[r * width + c]!;
      if (isNoData(v, nodata)) return false;
      win[k++] = v;
    }
  }
  return true;
}

function gradX(win: number[], resX: number): number {
  return ((win[2]! + 2 * win[5]! + win[8]!) - (win[0]! + 2 * win[3]! + win[6]!)) / (8 * resX);
}

function gradY(win: number[], resY: number): number {
  return ((win[6]! + 2 * win[7]! + win[8]!) - (win[0]! + 2 * win[1]! + win[2]!)) / (8 * resY);
}

export function computeHillshade(
  grid: DemGrid,
  azimuth = 315,
  altitude = 45,
  zFactor = 1,
): Float32Array {
  const { width, height, elevations, resX, resY, nodata } = grid;
  const out = new Float32Array(width * height);
  const zenithRad = (90 - altitude) * DEG;
  const azimuthRad = ((360 - azimuth + 90) % 360) * DEG;
  const cosZenith = Math.cos(zenithRad);
  const sinZenith = Math.sin(zenithRad);
  const win = new Array<number>(9);

  for (let row = 0; row < height; row++) {
    for (let col = 0; col < width; col++) {
      const i = row * width + col;
      if (!fillWindow(elevations, width, height, row, col, nodata, win)) {
        out[i] = TERRAIN_NODATA;
        continue;
      }
      const dzdx = gradX(win, resX) * zFactor;
      const dzdy = gradY(win, resY) * zFactor;
      const slopeRad = Math.atan(Math.sqrt(dzdx * dzdx + dzdy * dzdy));
      let aspectRad = 0;
      if (dzdx !== 0) {
        aspectRad = Math.atan2(dzdy, -dzdx);
        if (aspectRad < 0) aspectRad += 2 * Math.PI;
      } else if (dzdy > 0) {
        aspectRad = Math.PI / 2;
      } else if (dzdy < 0) {
        aspectRad = (3 * Math.PI) / 2;
      }
      const value =
        255 *
        (cosZenith * Math.cos(slopeRad) +
          sinZenith * Math.sin(slopeRad) * Math.cos(azimuthRad - aspectRad));
      out[i] = Math.max(0, Math.min(255, value));
    }
  }
  return out;
}

export function computeSlope(
  grid: DemGrid,
  units: "degrees" | "percent" = "degrees",
  zFactor = 1,
): Float32Array {
  const { width, height, elevations, resX, resY, nodata } = grid;
  const out = new Float32Array(width * height);
  const win = new Array<number>(9);
  for (let row = 0; row < height; row++) {
    for (let col = 0; col < width; col++) {
      const i = row * width + col;
      if (!fillWindow(elevations, width, height, row, col, nodata, win)) {
        out[i] = TERRAIN_NODATA;
        continue;
      }
      const dzdx = gradX(win, resX) * zFactor;
      const dzdy = gradY(win, resY) * zFactor;
      const rise = Math.sqrt(dzdx * dzdx + dzdy * dzdy);
      out[i] = units === "percent" ? rise * 100 : Math.atan(rise) / DEG;
    }
  }
  return out;
}

export function computeAspect(grid: DemGrid): Float32Array {
  const { width, height, elevations, resX, resY, nodata } = grid;
  const out = new Float32Array(width * height);
  const win = new Array<number>(9);
  for (let row = 0; row < height; row++) {
    for (let col = 0; col < width; col++) {
      const i = row * width + col;
      if (!fillWindow(elevations, width, height, row, col, nodata, win)) {
        out[i] = TERRAIN_NODATA;
        continue;
      }
      const dzdx = gradX(win, resX);
      const dzdy = gradY(win, resY);
      if (dzdx === 0 && dzdy === 0) {
        out[i] = TERRAIN_NODATA;
        continue;
      }
      let a = Math.atan2(dzdy, -dzdx) / DEG;
      if (a < 0) a = 90 - a;
      else if (a > 90) a = 360 - a + 90;
      else a = 90 - a;
      out[i] = a;
    }
  }
  return out;
}

import type { TerrainDerivativeKind } from "./types.js";

export function computeDerivative(
  grid: DemGrid,
  kind: TerrainDerivativeKind,
  options?: { contourInterval?: number; zFactor?: number },
): Float32Array {
  switch (kind) {
    case "hillshade":
      return computeHillshade(grid, 315, 45, options?.zFactor ?? 1);
    case "slope":
      return computeSlope(grid, "degrees", options?.zFactor ?? 1);
    case "aspect":
      return computeAspect(grid);
    case "contour":
      return computeSlope(grid, "degrees", options?.zFactor ?? 1);
    default:
      return grid.elevations.slice();
  }
}
