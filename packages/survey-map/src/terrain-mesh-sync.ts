import type { LayerNode } from "@survey/core";
import { effective3dOpacity, getLayer3dMetadata } from "@survey/core";
import type { TerrainEngine } from "@survey/terrain";
import type maplibregl from "maplibre-gl";

function terrainSourceId(layerId: string): string {
  return `survey-terrain-dem-${layerId}`;
}

function derivativeLayerId(layerId: string): string {
  return `survey-terrain-derivative-${layerId}`;
}

function terrainMeta(layer: LayerNode): {
  terrainSourceId: string | null;
  bounds: [number, number, number, number] | null;
  exaggeration: number;
} {
  const meta = layer.metadata as {
    terrainSourceId?: string;
    bounds?: [number, number, number, number];
    verticalExaggeration?: number;
  };
  const layer3d = getLayer3dMetadata(layer.metadata);
  return {
    terrainSourceId: meta.terrainSourceId ?? null,
    bounds: meta.bounds ?? null,
    exaggeration:
      (meta.verticalExaggeration ?? 1) + (layer3d.elevationOffset ?? 0) / 100,
  };
}

export class TerrainMeshSync {
  private activeTerrainLayerId: string | null = null;

  constructor(
    private readonly map: maplibregl.Map,
    private readonly terrain: TerrainEngine,
  ) {}

  sync(layers: LayerNode[], viewMode: string): void {
    if (!this.map.isStyleLoaded()) return;
    const terrainLayers = layers.filter(
      (l) => l.type === "terrain" && l.visible !== false,
    );

    for (const layer of layers.filter((l) => l.type === "terrain")) {
      const demId = terrainSourceId(layer.id);
      const derivId = derivativeLayerId(layer.id);
      if (layer.visible === false || viewMode === "2d") {
        this.removeLayerIfPresent(derivId);
        if (this.activeTerrainLayerId === layer.id) {
          this.map.setTerrain(null);
          this.activeTerrainLayerId = null;
        }
        continue;
      }
      const { terrainSourceId: engineId, bounds, exaggeration } = terrainMeta(layer);
      if (!engineId || !bounds) continue;

      const layer3d = getLayer3dMetadata(layer.metadata);
      const derivOpacity = effective3dOpacity(layer.opacity ?? 0.85, layer3d);

      const rgbUrl = this.terrain.getTerrainRgbUrl(engineId);
      if (!rgbUrl) continue;

      const [west, south, east, north] = bounds;
      if (!this.map.getSource(demId)) {
        this.map.addSource(demId, {
          type: "image",
          url: rgbUrl,
          coordinates: [
            [west, north],
            [east, north],
            [east, south],
            [west, south],
          ],
        });
      } else {
        const src = this.map.getSource(demId) as maplibregl.ImageSource;
        src.updateImage({ url: rgbUrl, coordinates: src.coordinates });
      }

      const derivUrl = this.terrain.getDerivativeUrl(engineId);
      const derivKind = this.terrain.getDerivative(engineId);
      if (derivUrl && derivKind !== "none") {
        if (!this.map.getSource(derivId)) {
          this.map.addSource(derivId, {
            type: "image",
            url: derivUrl,
            coordinates: [
              [west, north],
              [east, north],
              [east, south],
              [west, south],
            ],
          });
          this.map.addLayer({
            id: derivId,
            type: "raster",
            source: derivId,
            paint: { "raster-opacity": derivOpacity },
          });
        } else {
          const src = this.map.getSource(derivId) as maplibregl.ImageSource;
          src.updateImage({ url: derivUrl, coordinates: src.coordinates });
          this.map.setPaintProperty(derivId, "raster-opacity", derivOpacity);
        }
      } else {
        this.removeLayerIfPresent(derivId);
      }

      if (viewMode !== "2d") {
        const demRasterId = `${demId}-raster-dem`;
        if (!this.map.getSource(demRasterId)) {
          this.map.addSource(demRasterId, {
            type: "raster-dem",
            tiles: [rgbUrl],
            tileSize: 256,
            maxzoom: 14,
            encoding: "mapbox",
          });
        }
        this.map.setTerrain({ source: demRasterId, exaggeration });
        this.activeTerrainLayerId = layer.id;
      }
    }

    if (terrainLayers.length === 0 && this.activeTerrainLayerId) {
      this.map.setTerrain(null);
      this.activeTerrainLayerId = null;
    }
  }

  clear(): void {
    if (!this.map.isStyleLoaded()) return;
    this.map.setTerrain(null);
    this.activeTerrainLayerId = null;
  }

  private removeLayerIfPresent(id: string): void {
    if (this.map.getLayer(id)) this.map.removeLayer(id);
    if (this.map.getSource(id)) this.map.removeSource(id);
  }
}
