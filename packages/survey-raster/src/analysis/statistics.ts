import type { BandStatistics, Histogram } from "../raster-engine.js";

/** Min/max/mean/stddev for a band plane, ignoring nodata. */
export function computeBandStatistics(
  values: Float32Array,
  nodata?: number,
): BandStatistics {
  let min = Infinity;
  let max = -Infinity;
  let sum = 0;
  let count = 0;
  for (let i = 0; i < values.length; i++) {
    const v = values[i]!;
    if (!Number.isFinite(v)) continue;
    if (nodata != null && v === nodata) continue;
    min = Math.min(min, v);
    max = Math.max(max, v);
    sum += v;
    count++;
  }
  if (count === 0) return { min: 0, max: 0, mean: 0, stddev: 0 };
  const mean = sum / count;
  let varSum = 0;
  for (let i = 0; i < values.length; i++) {
    const v = values[i]!;
    if (!Number.isFinite(v) || (nodata != null && v === nodata)) continue;
    const d = v - mean;
    varSum += d * d;
  }
  return {
    min,
    max,
    mean,
    stddev: Math.sqrt(varSum / count),
  };
}

/** Histogram with linear bins between data min and max. */
export function computeHistogram(
  values: Float32Array,
  bins = 256,
  nodata?: number,
): Histogram {
  const stats = computeBandStatistics(values, nodata);
  const span = stats.max - stats.min || 1;
  const counts = new Array(bins).fill(0);
  const binEdges = Array.from({ length: bins }, (_, i) => stats.min + (span * i) / bins);

  for (let i = 0; i < values.length; i++) {
    const v = values[i]!;
    if (!Number.isFinite(v) || (nodata != null && v === nodata)) continue;
    const idx = Math.min(bins - 1, Math.floor(((v - stats.min) / span) * bins));
    counts[idx] = (counts[idx] ?? 0) + 1;
  }

  return { bins: binEdges, counts };
}
