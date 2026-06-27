import type { Layer } from "@deck.gl/core";

export type DeckLayerType =
  | "geojson"
  | "pointcloud"
  | "tile3d"
  | "bitmap"
  | "terrain"
  | "text"
  | "scenegraph"
  | "polygon"
  | "scatterplot"
  | "path"
  | "trips";

export interface DeckLayerContext {
  layerId: string;
  layerType: DeckLayerType;
  visible: boolean;
  opacity: number;
}

export interface DeckLayerPlugin {
  id: string;
  label: string;
  layerTypes: DeckLayerType[];
  createLayer(ctx: DeckLayerContext): Layer | null;
}

const registry = new Map<string, DeckLayerPlugin>();

export function registerDeckLayerPlugin(plugin: DeckLayerPlugin): void {
  registry.set(plugin.id, plugin);
}

export function getDeckLayerPlugin(id: string): DeckLayerPlugin | undefined {
  return registry.get(id);
}

export function listDeckLayerPlugins(): DeckLayerPlugin[] {
  return [...registry.values()];
}
