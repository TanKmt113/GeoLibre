import type { Layer } from "@deck.gl/core";
import type { DeckLayerContext, DeckLayerPlugin } from "../deck-layer-registry.js";

/** Terrain mesh deck plugin — raster-dem is MapLibre-native; deck stub for registry. */
export function createTerrainDeckPlugin(): DeckLayerPlugin {
  return {
    id: "terrain",
    label: "Terrain Mesh",
    layerTypes: ["terrain"],
    createLayer(_ctx: DeckLayerContext): Layer | null {
      return null;
    },
  };
}
