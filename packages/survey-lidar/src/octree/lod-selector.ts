import type { BBox3D } from "@survey/core";
import type { OctreeNode } from "./octree-builder.js";

export interface LodCamera {
  zoom: number;
  pitch: number;
  center: [number, number];
}

function nodeScreenError(node: OctreeNode, camera: LodCamera, lodBias: number): number {
  const span =
    Math.max(
      node.bounds.maxX - node.bounds.minX,
      node.bounds.maxY - node.bounds.minY,
      node.bounds.maxZ - node.bounds.minZ,
    ) || 1;
  const zoomFactor = Math.pow(2, Math.max(0, 14 - camera.zoom));
  const pitchFactor = 1 + camera.pitch / 90;
  return (span / zoomFactor) * pitchFactor * lodBias;
}

function inFrustum(node: OctreeNode, camera: LodCamera): boolean {
  const [lng, lat] = camera.center;
  const pad = 0.5 / Math.pow(2, Math.max(1, camera.zoom));
  return (
    node.bounds.maxX >= lng - pad &&
    node.bounds.minX <= lng + pad &&
    node.bounds.maxY >= lat - pad &&
    node.bounds.minY <= lat + pad
  );
}

/** Select leaf or coarse nodes based on screen-space error and frustum. */
export function selectLodNodes(
  root: OctreeNode,
  camera: LodCamera,
  lodBias = 1,
  maxError = 4,
): OctreeNode[] {
  const selected: OctreeNode[] = [];

  const visit = (node: OctreeNode) => {
    if (!inFrustum(node, camera)) return;
    const error = nodeScreenError(node, camera, lodBias);
    if (node.children.length === 0 || error <= maxError) {
      selected.push(node);
      return;
    }
    for (const child of node.children) visit(child);
  };

  visit(root);
  return selected.length > 0 ? selected : [root];
}

export function boundsToBBox3D(
  bounds: [number, number, number, number, number, number],
): BBox3D {
  return {
    minX: bounds[0],
    minY: bounds[1],
    minZ: bounds[2],
    maxX: bounds[3],
    maxY: bounds[4],
    maxZ: bounds[5],
  };
}
