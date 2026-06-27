export type SpectralIndex = "ndvi" | "ndwi" | "ndbi";

function safeRatio(num: number, den: number): number {
  if (!Number.isFinite(num) || !Number.isFinite(den) || den === 0) return NaN;
  return (num - den) / (num + den);
}

/** Compute a single spectral index sample (band values at one pixel). */
export function spectralIndexValue(
  op: SpectralIndex,
  bands: Float32Array[],
  bandIndices: number[],
  pixel: number,
  nodata?: number,
): number {
  const sample = (idx: number) => {
    const v = bands[idx]?.[pixel];
    if (v == null || !Number.isFinite(v)) return NaN;
    if (nodata != null && v === nodata) return NaN;
    return v;
  };

  const [a, b] = bandIndices;
  const va = sample(a ?? 0);
  const vb = sample(b ?? 1);
  if (!Number.isFinite(va) || !Number.isFinite(vb)) return NaN;

  switch (op) {
    case "ndvi":
      return safeRatio(vb, va);
    case "ndwi":
      return safeRatio(va, vb);
    case "ndbi":
      return safeRatio(va, vb);
    default:
      return NaN;
  }
}

/** Rasterize a spectral index over interleaved overview bands. */
export function computeIndexRaster(
  op: SpectralIndex,
  bands: Float32Array[],
  bandIndices: number[],
  pixels: number,
  nodata?: number,
): Float32Array {
  const out = new Float32Array(pixels);
  for (let i = 0; i < pixels; i++) {
    out[i] = spectralIndexValue(op, bands, bandIndices, i, nodata);
  }
  return out;
}

/** Map index values (−1…1) to a green ramp RGBA tile. */
export function indexToRgba(
  values: Float32Array,
  width: number,
  height: number,
): Uint8Array {
  const rgba = new Uint8Array(width * height * 4);
  for (let i = 0; i < values.length; i++) {
    const v = values[i]!;
    if (!Number.isFinite(v)) continue;
    const t = Math.max(0, Math.min(1, (v + 1) / 2));
    rgba[i * 4] = Math.round((1 - t) * 180);
    rgba[i * 4 + 1] = Math.round(t * 220);
    rgba[i * 4 + 2] = Math.round((1 - Math.abs(v)) * 80);
    rgba[i * 4 + 3] = 255;
  }
  return rgba;
}
