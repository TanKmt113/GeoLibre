import type { BBox3D } from "@survey/core";

export interface ClipUniforms {
  min: [number, number, number];
  max: [number, number, number];
}

export function clipUniformsFromBox(box: BBox3D | null): ClipUniforms | null {
  if (!box) return null;
  return {
    min: [box.minX, box.minY, box.minZ],
    max: [box.maxX, box.maxY, box.maxZ],
  };
}

export function filterPositionsByBox(
  positions: Float32Array,
  count: number,
  box: BBox3D,
): { positions: Float32Array; count: number } {
  const kept: number[] = [];
  for (let i = 0; i < count; i++) {
    const x = positions[i * 3]!;
    const y = positions[i * 3 + 1]!;
    const z = positions[i * 3 + 2]!;
    if (
      x >= box.minX &&
      x <= box.maxX &&
      y >= box.minY &&
      y <= box.maxY &&
      z >= box.minZ &&
      z <= box.maxZ
    ) {
      kept.push(i);
    }
  }
  const out = new Float32Array(kept.length * 3);
  for (let j = 0; j < kept.length; j++) {
    const i = kept[j]!;
    out[j * 3] = positions[i * 3]!;
    out[j * 3 + 1] = positions[i * 3 + 1]!;
    out[j * 3 + 2] = positions[i * 3 + 2]!;
  }
  return { positions: out, count: kept.length };
}
