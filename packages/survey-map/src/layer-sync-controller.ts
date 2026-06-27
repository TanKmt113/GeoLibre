import type { LayerNode, BBox, GeoFeature, StyleDefinition } from "@survey/core";
import type { VectorLayerData } from "@survey/core";
import { MAP_FEATURE_SYNC_CAP, MAP_HIGHLIGHT_SPARSE_THRESHOLD } from "@survey/core";
import type maplibregl from "maplibre-gl";
import { spatialIndex } from "@survey/spatial";
import { toMapLibreLayers } from "./style/maplibre-style.js";
import {
  linetypeToDashArray,
  resolveCadLinetype,
  resolveCadMapStyle,
  resolveCadMapVisible,
} from "./cad-style-resolve.js";

export interface LayerSyncDeps {
  getLayers: () => LayerNode[];
  getLayerData: (layerId: string) => VectorLayerData | undefined;
}

const DEBOUNCE_MS = 120;

export class LayerSyncController {
  private synced = new Set<string>();
  private styleHashes = new Map<string, string>();
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private styleReady = false;
  private pendingSync = false;
  private pendingFitBounds: BBox | null = null;
  private onStyleReady: (() => void) | null = null;

  constructor(
    private map: maplibregl.Map,
    private deps: LayerSyncDeps,
  ) {
    const markReady = () => {
      this.styleReady = true;
      if (this.pendingSync) this.sync();
      if (this.pendingFitBounds) {
        const bounds = this.pendingFitBounds;
        this.pendingFitBounds = null;
        this.fitBounds(bounds);
      }
    };
    this.onStyleReady = markReady;
    if (this.map.isStyleLoaded()) {
      markReady();
    } else {
      this.map.once("load", markReady);
    }
  }

  syncDebounced(): void {
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
    this.debounceTimer = setTimeout(() => this.sync(), DEBOUNCE_MS);
  }

  sync(): void {
    if (!this.styleReady) {
      this.pendingSync = true;
      return;
    }
    this.pendingSync = false;

    const layers = this.deps.getLayers().filter((l) => l.type === "vector");
    const visibleIds = new Set(
      layers.filter((l) => resolveCadMapVisible(l)).map((l) => l.id),
    );

    for (const layer of layers) {
      if (!resolveCadMapVisible(layer)) {
        this.removeLayer(layer.id);
        continue;
      }

      const meta = layer.metadata as Record<string, unknown>;
      const pendingWizard = meta.crsPendingWizard === true;
      const hasAssignment = Boolean(meta.crsAssignment);
      const statsBounds = (meta.stats as { bounds?: BBox } | undefined)?.bounds;
      const displayableWhilePending =
        pendingWizard &&
        !hasAssignment &&
        statsBounds &&
        isValidWgs84Bounds(statsBounds);
      if (pendingWizard && !hasAssignment && !displayableWhilePending) {
        if (this.synced.has(layer.id)) this.removeLayer(layer.id);
        continue;
      }

      const data = this.deps.getLayerData(layer.id);
      if (!data) {
        if (this.synced.has(layer.id)) this.removeLayer(layer.id);
        continue;
      }

      const sourceId = `survey-source-${layer.id}`;
      const fc = this.toFeatureCollection(data);
      const style = resolveCadMapStyle(layer);
      const styleKey = JSON.stringify({
        style,
        linetype: resolveCadLinetype(layer),
      });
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
        this.applyCadLinetype(layer.id, resolveCadLinetype(layer));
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
          this.applyCadLinetype(layer.id, resolveCadLinetype(layer));
          this.styleHashes.set(layer.id, styleKey);
        }
      }

      const opacity = Math.max(0, Math.min(1, layer.opacity));
      this.setLayerOpacity(layer.id, opacity, style);

      void this.rebuildSpatialIndex(layer.id, data);
    }

    for (const id of [...this.synced]) {
      if (!visibleIds.has(id)) this.removeLayer(id);
    }
  }

  fitBounds(bbox: BBox): void {
    if (!this.styleReady) {
      this.pendingFitBounds = bbox;
      return;
    }
    if (!isValidWgs84Bounds(bbox)) return;
    this.map.fitBounds(
      [
        [bbox[0], bbox[1]],
        [bbox[2], bbox[3]],
      ],
      { padding: 40, duration: 800, maxZoom: 18 },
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

    const total = this.countFeatures(data);
    const selected = new Set(selectedIds);
    const applyState = (featureId: string, state: Record<string, boolean>) => {
      try {
        this.map.setFeatureState({ source: sourceId, id: featureId }, state);
      } catch {
        /* ignore */
      }
    };

    if (total > MAP_HIGHLIGHT_SPARSE_THRESHOLD) {
      for (const id of selected) {
        applyState(id, { selected: true, hover: id === hoverId });
      }
      if (hoverId && !selected.has(hoverId)) {
        applyState(hoverId, { selected: false, hover: true });
      }
      return;
    }

    for (const chunk of data.chunks) {
      for (const f of chunk) {
        applyState(f.id, {
          selected: selected.has(f.id),
          hover: f.id === hoverId,
        });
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
    if (this.onStyleReady) {
      this.map.off("load", this.onStyleReady);
      this.onStyleReady = null;
    }
    for (const id of [...this.synced]) this.removeLayer(id);
  }

  private applyCadLinetype(layerId: string, linetype?: string): void {
    const dash = linetypeToDashArray(linetype);
    const prefix = `survey-layer-${layerId}`;
    const style = this.map.getStyle();
    if (!style?.layers) return;
    for (const l of style.layers) {
      if (!l.id.startsWith(prefix) || l.type !== "line") continue;
      if (dash) {
        this.map.setPaintProperty(l.id, "line-dasharray", dash);
      } else {
        this.map.setPaintProperty(l.id, "line-dasharray", undefined);
      }
    }
  }

  private setLayerOpacity(
    layerId: string,
    layerOpacity: number,
    style: StyleDefinition,
  ): void {
    const prefix = `survey-layer-${layerId}`;
    const styleLayers = this.map.getStyle()?.layers;
    if (!styleLayers) return;
    for (const l of styleLayers) {
      if (!l.id.startsWith(prefix)) continue;
      if (l.type === "circle") {
        const base = style.point?.opacity ?? 1;
        this.map.setPaintProperty(l.id, "circle-opacity", base * layerOpacity);
      } else if (l.type === "line") {
        const lineBase = l.id.endsWith("-outline") ? 1 : (style.line?.opacity ?? 1);
        this.map.setPaintProperty(l.id, "line-opacity", lineBase * layerOpacity);
      } else if (l.type === "fill") {
        const base = style.polygon?.fillOpacity ?? 0;
        this.map.setPaintProperty(l.id, "fill-opacity", base * layerOpacity);
      } else if (l.type === "symbol") {
        this.map.setPaintProperty(l.id, "text-opacity", layerOpacity);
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
    spatialIndex.destroy(layerId);
  }

  private flattenFeatures(data: VectorLayerData): GeoFeature[] {
    const out: GeoFeature[] = [];
    for (const chunk of data.chunks) {
      for (const f of chunk) out.push(f);
    }
    return out;
  }

  private async rebuildSpatialIndex(
    layerId: string,
    data: VectorLayerData,
  ): Promise<void> {
    await spatialIndex.rebuildIfStale(
      layerId,
      data.revision,
      this.flattenFeatures(data),
    );
  }

  private toFeatureCollection(data: VectorLayerData): GeoJSON.FeatureCollection {
    const features: GeoJSON.Feature[] = [];
    const cap = MAP_FEATURE_SYNC_CAP;
    let added = 0;

    outer: for (const chunk of data.chunks) {
      for (const f of chunk) {
        if (added >= cap) break outer;
        features.push({
          type: "Feature",
          id: f.id,
          geometry: f.geometry,
          properties: f.properties,
        });
        added++;
      }
    }

    return { type: "FeatureCollection", features };
  }

  private countFeatures(data: VectorLayerData): number {
    let n = 0;
    for (const chunk of data.chunks) n += chunk.length;
    return n;
  }
}

function isValidWgs84Bounds(bbox: BBox): boolean {
  const [west, south, east, north] = bbox;
  if (![west, south, east, north].every(Number.isFinite)) return false;
  if (west < -180 || east > 180 || south < -90 || north > 90) return false;
  if (west >= east || south >= north) return false;
  return true;
}
