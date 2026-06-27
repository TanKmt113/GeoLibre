import type { BBox3D } from "@survey/core";

export interface OctreeNode {
  key: string;
  level: number;
  bounds: BBox3D;
  pointStart: number;
  pointCount: number;
  children: OctreeNode[];
}

const MAX_POINTS = 50_000;

function expandBounds(
  bounds: BBox3D,
  x: number,
  y: number,
  z: number,
): void {
  if (x < bounds.minX) bounds.minX = x;
  if (y < bounds.minY) bounds.minY = y;
  if (z < bounds.minZ) bounds.minZ = z;
  if (x > bounds.maxX) bounds.maxX = x;
  if (y > bounds.maxY) bounds.maxY = y;
  if (z > bounds.maxZ) bounds.maxZ = z;
}

function childIndex(x: number, y: number, z: number, mid: BBox3D): number {
  let idx = 0;
  if (x >= (mid.minX + mid.maxX) / 2) idx |= 1;
  if (y >= (mid.minY + mid.maxY) / 2) idx |= 2;
  if (z >= (mid.minZ + mid.maxZ) / 2) idx |= 4;
  return idx;
}

function splitNode(
  positions: Float32Array,
  indices: number[],
  bounds: BBox3D,
  level: number,
  key: string,
): OctreeNode {
  if (indices.length <= MAX_POINTS) {
    return {
      key,
      level,
      bounds,
      pointStart: indices[0] ?? 0,
      pointCount: indices.length,
      children: [],
    };
  }

  const mid: BBox3D = {
    minX: bounds.minX,
    minY: bounds.minY,
    minZ: bounds.minZ,
    maxX: bounds.maxX,
    maxY: bounds.maxY,
    maxZ: bounds.maxZ,
  };
  const buckets: number[][] = Array.from({ length: 8 }, () => []);
  for (const i of indices) {
    const x = positions[i * 3]!;
    const y = positions[i * 3 + 1]!;
    const z = positions[i * 3 + 2]!;
    buckets[childIndex(x, y, z, mid)]!.push(i);
  }

  const children: OctreeNode[] = [];
  for (let c = 0; c < 8; c++) {
    const bucket = buckets[c]!;
    if (bucket.length === 0) continue;
    const childBounds: BBox3D = { ...bounds };
    const cx = (bounds.minX + bounds.maxX) / 2;
    const cy = (bounds.minY + bounds.maxY) / 2;
    const cz = (bounds.minZ + bounds.maxZ) / 2;
    if (c & 1) childBounds.minX = cx;
    else childBounds.maxX = cx;
    if (c & 2) childBounds.minY = cy;
    else childBounds.maxY = cy;
    if (c & 4) childBounds.minZ = cz;
    else childBounds.maxZ = cz;
    children.push(splitNode(positions, bucket, childBounds, level + 1, `${key}-${c}`));
  }

  return {
    key,
    level,
    bounds,
    pointStart: indices[0] ?? 0,
    pointCount: indices.length,
    children,
  };
}

/** Build a simple 8-child octree over point indices. */
export function buildOctree(
  positions: Float32Array,
  count: number,
): OctreeNode {
  const bounds: BBox3D = {
    minX: Infinity,
    minY: Infinity,
    minZ: Infinity,
    maxX: -Infinity,
    maxY: -Infinity,
    maxZ: -Infinity,
  };
  const indices: number[] = [];
  for (let i = 0; i < count; i++) {
    indices.push(i);
    expandBounds(
      bounds,
      positions[i * 3]!,
      positions[i * 3 + 1]!,
      positions[i * 3 + 2]!,
    );
  }
  return splitNode(positions, indices, bounds, 0, "r");
}

export function flattenOctreeNodes(root: OctreeNode): OctreeNode[] {
  const out: OctreeNode[] = [];
  const walk = (node: OctreeNode) => {
    out.push(node);
    for (const child of node.children) walk(child);
  };
  walk(root);
  return out;
}
