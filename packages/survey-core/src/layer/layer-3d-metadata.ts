import type { Layer3DMetadata } from "../types/phase5.js";

const DEFAULT_LAYER_3D: Layer3DMetadata = {
  renderMode: "deck",
  lodBias: 0,
  elevationOffset: 0,
  edlEnabled: false,
  pointSize: 2,
  colorMode: "elevation",
  opacity3d: 1,
};

export function getLayer3dMetadata(
  metadata: Record<string, unknown>,
): Layer3DMetadata {
  const stored = metadata.layer3d as Layer3DMetadata | undefined;
  return { ...DEFAULT_LAYER_3D, ...stored };
}

export function mergeLayer3dMetadata(
  metadata: Record<string, unknown>,
  patch: Partial<Layer3DMetadata>,
): Record<string, unknown> {
  const prev = getLayer3dMetadata(metadata);
  return { ...metadata, layer3d: { ...prev, ...patch } };
}

export const LAYER_3D_TYPES = [
  "pointcloud",
  "terrain",
  "cog-raster",
  "photogrammetry",
] as const;

export type Layer3DCapableType = (typeof LAYER_3D_TYPES)[number];

export function isLayer3DCapable(type: string): type is Layer3DCapableType {
  return (LAYER_3D_TYPES as readonly string[]).includes(type);
}

export function effective3dOpacity(
  layerOpacity: number,
  layer3d: Layer3DMetadata,
): number {
  const o = layer3d.opacity3d ?? layerOpacity;
  return Math.max(0, Math.min(1, o));
}
