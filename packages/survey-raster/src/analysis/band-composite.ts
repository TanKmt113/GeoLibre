import type { StretchParams } from "./display-params.js";
import { percentileStretch } from "./display-params.js";

/** Build an RGB preview from three band planes with optional stretch. */
export function bandComposite(
  bands: Float32Array[],
  rgbIndices: [number, number, number],
  width: number,
  height: number,
  stretch?: StretchParams,
  nodata?: number,
): Uint8Array {
  const pixels = width * height;
  const rgba = new Uint8Array(pixels * 4);
  const planes = rgbIndices.map((idx) => {
    const src = bands[idx];
    if (!src) return new Float32Array(pixels);
    return stretch ? percentileStretch(src, stretch, nodata) : src;
  });

  for (let i = 0; i < pixels; i++) {
    const vals = planes.map((p) => p[i]!);
    if (nodata != null && vals.some((v) => v === nodata)) continue;
    rgba[i * 4] = scaleChannel(vals[0]!);
    rgba[i * 4 + 1] = scaleChannel(vals[1]!);
    rgba[i * 4 + 2] = scaleChannel(vals[2]!);
    rgba[i * 4 + 3] = 255;
  }
  return rgba;
}

function scaleChannel(value: number): number {
  if (!Number.isFinite(value)) return 0;
  if (value >= 0 && value <= 1) return Math.round(value * 255);
  if (value >= 0 && value <= 255) return Math.round(value);
  return Math.max(0, Math.min(255, Math.round(value)));
}
