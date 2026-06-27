export interface StretchParams {
  min?: number;
  max?: number;
  /** Percentile clip, e.g. [2, 98]. */
  percentiles?: [number, number];
}

export interface DisplayParams {
  contrast?: number;
  brightness?: number;
  gamma?: number;
  stretch?: StretchParams;
  colormap?: string;
  transparency?: number;
}

function sortedFinite(values: Float32Array, nodata?: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < values.length; i++) {
    const v = values[i]!;
    if (!Number.isFinite(v)) continue;
    if (nodata != null && v === nodata) continue;
    out.push(v);
  }
  out.sort((a, b) => a - b);
  return out;
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.max(
    0,
    Math.min(sorted.length - 1, Math.floor((p / 100) * (sorted.length - 1))),
  );
  return sorted[idx]!;
}

/** Stretch band values to 0–255 range using min/max or percentiles. */
export function percentileStretch(
  values: Float32Array,
  stretch: StretchParams,
  nodata?: number,
): Float32Array {
  const out = new Float32Array(values.length);
  let min = stretch.min;
  let max = stretch.max;
  if (min == null || max == null) {
    const sorted = sortedFinite(values, nodata);
    const [lo, hi] = stretch.percentiles ?? [2, 98];
    min = min ?? percentile(sorted, lo);
    max = max ?? percentile(sorted, hi);
  }
  const span = max - min || 1;
  for (let i = 0; i < values.length; i++) {
    const v = values[i]!;
    if (nodata != null && v === nodata) {
      out[i] = NaN;
      continue;
    }
    out[i] = Math.max(0, Math.min(255, ((v - min) / span) * 255));
  }
  return out;
}

/** Apply brightness/contrast/gamma/transparency to an RGBA buffer (in place copy). */
export function applyDisplayParams(
  rgba: Uint8Array,
  params: DisplayParams,
): Uint8Array {
  const out = new Uint8Array(rgba);
  const contrast = params.contrast ?? 1;
  const brightness = params.brightness ?? 0;
  const gamma = params.gamma ?? 1;
  const alphaScale = 1 - (params.transparency ?? 0);

  for (let i = 0; i < out.length; i += 4) {
    for (let c = 0; c < 3; c++) {
      let v = out[i + c]! / 255;
      v = (v - 0.5) * contrast + 0.5 + brightness;
      v = Math.max(0, Math.min(1, v));
      if (gamma !== 1) v = Math.pow(v, 1 / gamma);
      out[i + c] = Math.round(v * 255);
    }
    out[i + 3] = Math.round(out[i + 3]! * alphaScale);
  }
  return out;
}
