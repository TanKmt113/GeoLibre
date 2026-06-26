import type { LayerNode, StyleDefinition, BBox } from "@survey/core";
import type { VectorLayerData } from "@survey/core";
import type maplibregl from "maplibre-gl";
import { toMapLibreLayers } from "./style/maplibre-style.js";

export interface LayerSyncDeps {
  getLayers: () => LayerNode[];
  getLayerData: (layerId: string) => VectorLayerData | undefined;
}

const DEBOUNCE_MS = 120;

export class LayerSyncController {
  private synced = new Set<string>();
  private styleHashes = new Map<string, string>();
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private map: maplibregl.Map,
    private deps: LayerSyncDeps,
  ) {}

  syncDebounced(): void {
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
    this.debounceTimer = setTimeout(() => this.sync(), DEBOUNCE_MS);
  }

  sync(): void {
    const layers = this.deps.getLayers().filter((l) => l.type === "vector");
    const visibleIds = new Set(
      layers.filter((l) => l.visible).map((l) => l.id),
    );

    for (const layer of layers) {
      if (!layer.visible) {
        this.removeLayer(layer.id);
        continue;
      }
      const data = this.deps.getLayerData(layer.id);
      if (!data) continue;

      const sourceId = `survey-source-${layer.id}`;
      const fc = this.toFeatureCollection(data);
      const style = (layer.metadata.style ?? {}) as StyleDefinition;
      const styleKey = JSON.stringify(style);
      const prevHash = this.styleHashes.get(layer.id);

      if (!this.map.getSource(sourceId)) {
        this.map.addSource(sourceId, {
          type: "geojson",
          data: fc,
          promoteId: "id",
        });
        for (const spec of toMapLibreLayers(layer.id, style)) {
          this.map.addLayer({ ...spec, layout: { visibility: "visible" } });
        }
        this.synced.add(layer.id);
        this.styleHashes.set(layer.id, styleKey);
      } else {
        const src = this.map.getSource(sourceId) as maplibregl.GeoJSONSource;
        src.setData(fc);
        if (prevHash !== styleKey) {
          this.removeMapLayers(layer.id);
          for (const spec of toMapLibreLayers(layer.id, style)) {
            this.map.addLayer({ ...spec, layout: { visibility: "visible" } });
          }
          this.styleHashes.set(layer.id, styleKey);
        }
      }

      const opacity = layer.opacity;
      this.setLayerOpacity(layer.id, opacity);
    }

    for (const id of [...this.synced]) {
      if (!visibleIds.has(id)) this.removeLayer(id);
    }
  }

  fitBounds(bbox: BBox): void {
    this.map.fitBounds(
      [
        [bbox[0], bbox[1]],
        [bbox[2], bbox[3]],
      ],
      { padding: 40, duration: 800 },
    );
  }

  fitSelection(bounds: BBox): void {
    this.fitBounds(bounds);
  }

  applySelectionHighlight(
    layerId: string,
    selectedIds: string[],
    hoverId: string | null,
  ): void {
    const sourceId = `survey-source-${layerId}`;
    const data = this.deps.getLayerData(layerId);
    if (!data) return;
    const selected = new Set(selectedIds);
    for (const chunk of data.chunks) {
      for (const f of chunk) {
        const state = {
          selected: selected.has(f.id),
          hover: f.id === hoverId,
        };
        try {
          this.map.setFeatureState({ source: sourceId, id: f.id }, state);
        } catch {
          /* ignore */
        }
      }
    }
  }

  setFeatureState(
    layerId: string,
    featureId: string,
    state: Record<string, unknown>,
  ): void {
    const sourceId = `survey-source-${layerId}`;
    try {
      this.map.setFeatureState(
        { source: sourceId, id: featureId },
        state,
      );
    } catch {
      /* source may not exist yet */
    }
  }

  destroy(): void {
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
    for (const id of [...this.synced]) this.removeLayer(id);
  }

  private setLayerOpacity(layerId: string, opacity: number): void {
    const prefix = `survey-layer-${layerId}`;
    const style = this.map.getStyle();
    if (!style?.layers) return;
    for (const l of style.layers) {
      if (!l.id.startsWith(prefix)) continue;
      if (l.type === "circle") {
        this.map.setPaintProperty(l.id, "circle-opacity", opacity);
      } else if (l.type === "line") {
        this.map.setPaintProperty(l.id, "line-opacity", opacity);
      } else if (l.type === "fill") {
        this.map.setPaintProperty(l.id, "fill-opacity", opacity);
      }
    }
  }

  private removeMapLayers(layerId: string): void {
    const prefix = `survey-layer-${layerId}`;
    const style = this.map.getStyle();
    if (!style?.layers) return;
    for (const l of [...style.layers]) {
      if (l.id.startsWith(prefix) && this.map.getLayer(l.id)) {
        this.map.removeLayer(l.id);
      }
    }
  }

  private removeLayer(layerId: string): void {
    this.removeMapLayers(layerId);
    const sourceId = `survey-source-${layerId}`;
    if (this.map.getSource(sourceId)) this.map.removeSource(sourceId);
    this.synced.delete(layerId);
    this.styleHashes.delete(layerId);
  }

  private toFeatureCollection(data: VectorLayerData): GeoJSON.FeatureCollection {
    const features: GeoJSON.Feature[] = [];
    for (const chunk of data.chunks) {
      for (const f of chunk) {
        features.push({
          type: "Feature",
          id: f.id,
          geometry: f.geometry,
          properties: f.properties,
        });
      }
    }
    return { type: "FeatureCollection", features };
  }
}
