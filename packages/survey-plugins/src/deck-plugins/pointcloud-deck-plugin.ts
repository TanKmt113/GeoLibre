import type { Layer } from "@deck.gl/core";
import type { DeckLayerContext, DeckLayerPlugin } from "../deck-layer-registry.js";

/** Delegates to runtime PointCloudRenderer via injected factory. */
export function createPointCloudDeckPlugin(
  getLayer: (layerId: string) => Layer | null,
): DeckLayerPlugin {
  return {
    id: "pointcloud",
    label: "Point Cloud",
    layerTypes: ["pointcloud"],
    createLayer(ctx: DeckLayerContext): Layer | null {
      if (!ctx.visible) return null;
      return getLayer(ctx.layerId);
    },
  };
}
