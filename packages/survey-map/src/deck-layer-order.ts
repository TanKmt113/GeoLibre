import type { Layer } from "@deck.gl/core";
import type { LayerNode } from "@survey/core";
import { getLayer3dMetadata } from "@survey/core";

/** Extract project layer id encoded in deck layer id. */
export function projectLayerIdFromDeckId(deckLayerId: string): string | null {
  const cog = deckLayerId.match(/^scene-cog-(.+)$/);
  if (cog) return cog[1]!;
  const pc = deckLayerId.match(/^pointcloud-(.+)$/);
  if (pc) return pc[1]!;
  return null;
}

/** Sort deck layers bottom-to-top by project layer `order`. */
export function sortDeckLayersByProjectOrder(
  deckLayers: Layer[],
  projectLayers: LayerNode[],
): Layer[] {
  const orderMap = new Map(projectLayers.map((l) => [l.id, l.order]));
  return [...deckLayers].sort((a, b) => {
    const aId = projectLayerIdFromDeckId(a.id);
    const bId = projectLayerIdFromDeckId(b.id);
    const ao = aId != null ? (orderMap.get(aId) ?? 0) : 0;
    const bo = bId != null ? (orderMap.get(bId) ?? 0) : 0;
    return ao - bo;
  });
}

export function layer3dForNode(layer: LayerNode) {
  return getLayer3dMetadata(layer.metadata);
}
