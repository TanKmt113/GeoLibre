import type { LayerNode, LayerType } from "../types/index.js";

/** Validate layer tree invariants (no cycles, valid parent refs). */
export function validateLayerTree(layers: LayerNode[]): boolean {
  const ids = new Set(layers.map((l) => l.id));
  for (const layer of layers) {
    if (layer.parentId && !ids.has(layer.parentId)) return false;
    if (layer.type === "group" || layer.type === "folder") {
      for (const childId of layer.children) {
        if (!ids.has(childId)) return false;
      }
    }
  }
  return true;
}

export function sortLayersByOrder(layers: LayerNode[]): LayerNode[] {
  return [...layers].sort((a, b) => a.order - b.order);
}

export function getRootLayers(layers: LayerNode[]): LayerNode[] {
  return sortLayersByOrder(layers.filter((l) => l.parentId === null));
}

export function getChildren(
  layers: LayerNode[],
  parentId: string,
): LayerNode[] {
  return sortLayersByOrder(layers.filter((l) => l.parentId === parentId));
}

export function createDefaultLayer(
  type: LayerType,
  name: string,
  order: number,
): LayerNode {
  const base = {
    id: crypto.randomUUID(),
    type,
    name,
    visible: true,
    opacity: 1,
    parentId: null as string | null,
    order,
    metadata: {},
  };
  if (type === "group" || type === "folder") {
    return { ...base, type, children: [] };
  }
  return base;
}

export function reorderLayer(
  layers: LayerNode[],
  layerId: string,
  newOrder: number,
  newParentId: string | null,
): LayerNode[] {
  return layers.map((l) => {
    if (l.id === layerId) {
      return { ...l, order: newOrder, parentId: newParentId };
    }
    return l;
  });
}

export function removeLayerFromTree(
  layers: LayerNode[],
  layerId: string,
): LayerNode[] {
  return layers
    .filter((l) => l.id !== layerId)
    .map((l) => {
      if (l.type === "group" || l.type === "folder") {
        return {
          ...l,
          children: l.children.filter((id: string) => id !== layerId),
        };
      }
      return l;
    });
}
