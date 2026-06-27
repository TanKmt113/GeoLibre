function scaleChannel(value: number): number {
  if (!Number.isFinite(value)) return 0;
  if (value >= 0 && value <= 1) return Math.round(value * 255);
  if (value >= 0 && value <= 255) return Math.round(value);
  return Math.max(0, Math.min(255, Math.round(value)));
}

/** Pack 1–4 band raster samples into RGBA Uint8 (length = width * height * 4). */
export function bandsToRgba(
  bands: ArrayLike<number>[],
  width: number,
  height: number,
  nodata?: number,
): Uint8Array {
  const pixels = width * height;
  const rgba = new Uint8Array(pixels * 4);
  const b0 = bands[0];
  if (!b0) return rgba;

  for (let i = 0; i < pixels; i++) {
    const v0 = b0[i]!;
    if (nodata != null && v0 === nodata) continue;
    if (bands.length >= 3) {
      rgba[i * 4] = scaleChannel(bands[0]![i]!);
      rgba[i * 4 + 1] = scaleChannel(bands[1]![i]!);
      rgba[i * 4 + 2] = scaleChannel(bands[2]![i]!);
    } else {
      const g = scaleChannel(v0);
      rgba[i * 4] = g;
      rgba[i * 4 + 1] = g;
      rgba[i * 4 + 2] = g;
    }
    rgba[i * 4 + 3] = 255;
  }
  return rgba;
}
