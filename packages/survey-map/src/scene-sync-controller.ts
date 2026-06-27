import type { LayerNode } from "@survey/core";
import { effective3dOpacity, getLayer3dMetadata } from "@survey/core";
import type { RasterEngine } from "@survey/raster";
import type { TerrainAnalysisOverlay } from "@survey/terrain";
import type { DeckOverlayController } from "../deck-overlay.js";
import { sortDeckLayersByProjectOrder } from "./deck-layer-order.js";
import { BitmapLayer } from "@deck.gl/layers";
import type { Layer } from "@deck.gl/core";
import type maplibregl from "maplibre-gl";

export interface SceneSyncDeps {
  getLayers: () => LayerNode[];
  raster: RasterEngine;
  deck: DeckOverlayController;
  getTerrainAnalysisOverlays?: () => TerrainAnalysisOverlay[];
}

function layerVisible(layer: LayerNode): boolean {
  return layer.visible !== false;
}

function cogSourceId(layer: LayerNode): string | null {
  const meta = layer.metadata as { cogSourceId?: string } | undefined;
  return meta?.cogSourceId ?? null;
}

function cogBounds(layer: LayerNode): [number, number, number, number] | null {
  const meta = layer.metadata as { bounds?: [number, number, number, number] } | undefined;
  return meta?.bounds ?? null;
}

export class SceneSyncController {
  private tileCache = new Map<string, CogBitmapTile>();

  constructor(
    private readonly map: maplibregl.Map,
    private readonly deps: SceneSyncDeps,
  ) {}

  async buildLayers(): Promise<Layer[]> {
    const layers = this.deps.getLayers().filter((l) => l.type === "cog-raster");
    const deckLayers: Layer[] = [];

    for (const layer of layers) {
      if (!layerVisible(layer)) continue;
      const sourceId = cogSourceId(layer);
      const bounds = cogBounds(layer);
      if (!sourceId || !bounds) continue;

      let tile = this.tileCache.get(layer.id);
      if (!tile) {
        const buffer = await this.deps.raster.readTile(sourceId, 0, 0, 0);
        const rgba = new Uint8Array(buffer);
        const meta = this.deps.raster.getSource(sourceId);
        const width = meta?.tileSize ?? 256;
        const height = Math.max(1, Math.floor(rgba.length / 4 / width));
        tile = { rgba, bounds, width, height };
        this.tileCache.set(layer.id, tile);
      }

      const [west, south, east, north] = tile.bounds;
      const layer3d = getLayer3dMetadata(layer.metadata);
      deckLayers.push(
        new BitmapLayer({
          id: `scene-cog-${layer.id}`,
          image: tile.rgba,
          bounds: [west, south, east, north],
          opacity: effective3dOpacity(layer.opacity ?? 1, layer3d),
          pickable: false,
        }),
      );
    }

    for (const overlay of this.deps.getTerrainAnalysisOverlays?.() ?? []) {
      const [west, south, east, north] = overlay.bounds;
      deckLayers.push(
        new BitmapLayer({
          id: `terrain-analysis-${overlay.id}`,
          image: overlay.rgba,
          bounds: [west, south, east, north],
          opacity: 0.75,
          pickable: false,
        }),
      );
    }

    return sortDeckLayersByProjectOrder(deckLayers, this.deps.getLayers());
  }

  async sync(extraLayers: Layer[] = []): Promise<void> {
    if (!this.deps.deck.mounted) return;
    const merged = [...(await this.buildLayers()), ...extraLayers];
    const sorted = sortDeckLayersByProjectOrder(merged, this.deps.getLayers());
    this.deps.deck.setLayers(sorted);
  }

  clear(): void {
    this.tileCache.clear();
    if (this.deps.deck.mounted) this.deps.deck.setLayers([]);
  }
}

interface CogBitmapTile {
  rgba: Uint8Array;
  bounds: [number, number, number, number];
  width: number;
  height: number;
}
