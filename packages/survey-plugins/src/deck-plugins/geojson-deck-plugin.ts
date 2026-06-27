import { GeoJsonLayer } from "@deck.gl/layers";
import type { Layer } from "@deck.gl/core";
import type { DeckLayerContext, DeckLayerPlugin } from "../deck-layer-registry.js";

export interface GeoJsonDeckData {
  data: GeoJSON.FeatureCollection;
}

export function createGeoJsonDeckPlugin(
  getData: (layerId: string) => GeoJsonDeckData | null,
): DeckLayerPlugin {
  return {
    id: "geojson",
    label: "GeoJSON",
    layerTypes: ["geojson"],
    createLayer(ctx: DeckLayerContext): Layer | null {
      const payload = getData(ctx.layerId);
      if (!payload || !ctx.visible) return null;
      return new GeoJsonLayer({
        id: `deck-geojson-${ctx.layerId}`,
        data: payload.data,
        opacity: ctx.opacity,
        pickable: true,
        stroked: true,
        filled: true,
      });
    },
  };
}
