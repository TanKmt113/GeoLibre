import { BitmapLayer } from "@deck.gl/layers";
import type { Layer } from "@deck.gl/core";
import type { DeckLayerContext, DeckLayerPlugin } from "../deck-layer-registry.js";

export interface CogBitmapLayerData {
  bounds: [number, number, number, number];
  rgba: Uint8Array;
  width: number;
  height: number;
}

export function createCogBitmapDeckPlugin(
  getTileData: (layerId: string) => CogBitmapLayerData | null,
): DeckLayerPlugin {
  return {
    id: "cog-bitmap",
    label: "COG Bitmap",
    layerTypes: ["bitmap"],
    createLayer(ctx: DeckLayerContext): Layer | null {
      const data = getTileData(ctx.layerId);
      if (!data || !ctx.visible) return null;
      const [west, south, east, north] = data.bounds;
      return new BitmapLayer({
        id: `cog-${ctx.layerId}`,
        image: data.rgba,
        bounds: [west, south, east, north],
        opacity: ctx.opacity,
        pickable: false,
      });
    },
  };
}
