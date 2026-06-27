import type { PointColorMode } from "@survey/core";

/** ASPRS classification standard color ramp (0–18). */
const ASPRS: [number, number, number][] = [
  [128, 128, 128],
  [128, 64, 0],
  [0, 128, 0],
  [0, 200, 0],
  [128, 255, 0],
  [255, 255, 0],
  [255, 128, 0],
  [255, 0, 0],
  [128, 0, 0],
  [255, 0, 255],
  [128, 0, 128],
  [0, 128, 128],
  [0, 255, 255],
  [0, 0, 255],
  [0, 0, 128],
  [128, 128, 255],
  [200, 200, 200],
  [64, 64, 64],
  [255, 255, 255],
];

export function classificationColor(classId: number): [number, number, number] {
  return ASPRS[classId] ?? [200, 200, 200];
}

export function buildClassificationColors(
  classifications: Uint8Array,
  count: number,
): Uint8Array {
  const out = new Uint8Array(count * 4);
  for (let i = 0; i < count; i++) {
    const [r, g, b] = classificationColor(classifications[i] ?? 0);
    out[i * 4] = r;
    out[i * 4 + 1] = g;
    out[i * 4 + 2] = b;
    out[i * 4 + 3] = 255;
  }
  return out;
}

export function buildElevationColors(
  positions: Float32Array,
  count: number,
  bounds: [number, number, number, number, number, number],
): Uint8Array {
  const out = new Uint8Array(count * 4);
  const minZ = bounds[2];
  const maxZ = bounds[5];
  const span = maxZ - minZ || 1;
  for (let i = 0; i < count; i++) {
    const z = positions[i * 3 + 2]!;
    const t = (z - minZ) / span;
    out[i * 4] = Math.round(255 * t);
    out[i * 4 + 1] = Math.round(128 * (1 - Math.abs(t - 0.5) * 2));
    out[i * 4 + 2] = Math.round(255 * (1 - t));
    out[i * 4 + 3] = 255;
  }
  return out;
}

export function buildIntensityColors(
  intensities: Uint16Array,
  count: number,
): Uint8Array {
  const out = new Uint8Array(count * 4);
  let max = 1;
  for (let i = 0; i < count; i++) {
    if (intensities[i]! > max) max = intensities[i]!;
  }
  for (let i = 0; i < count; i++) {
    const g = Math.round(((intensities[i] ?? 0) / max) * 255);
    out[i * 4] = g;
    out[i * 4 + 1] = g;
    out[i * 4 + 2] = g;
    out[i * 4 + 3] = 255;
  }
  return out;
}

export function colorsForMode(
  mode: PointColorMode,
  batch: {
    positions: Float32Array;
    count: number;
    bounds: [number, number, number, number, number, number];
    colors?: Uint8Array;
    intensities?: Uint16Array;
    classifications?: Uint8Array;
  },
): Uint8Array | undefined {
  switch (mode) {
    case "classification":
      return batch.classifications
        ? buildClassificationColors(batch.classifications, batch.count)
        : undefined;
    case "elevation":
      return buildElevationColors(batch.positions, batch.count, batch.bounds);
    case "intensity":
      return batch.intensities
        ? buildIntensityColors(batch.intensities, batch.count)
        : undefined;
    case "rgb":
      return batch.colors;
    case "single":
      return undefined;
    default:
      return undefined;
  }
}
