import type { GeoFeature } from "@survey/core";
import type { BBox } from "@survey/core";
import Flatbush from "flatbush";

export const SPATIAL_QUERY_THRESHOLD = 5000;

interface LayerIndexState {
  revision: number;
  bush: Flatbush;
  ids: string[];
  centers: [number, number][];
  featureCount: number;
}

function featureBBox(feature: GeoFeature): BBox | null {
  const g = feature.geometry;
  if (!g) return null;

  let west = Infinity;
  let south = Infinity;
  let east = -Infinity;
  let north = -Infinity;

  const visit = (coords: number[] | number[][] | number[][][]) => {
    if (typeof coords[0] === "number") {
      const [x, y] = coords as number[];
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      west = Math.min(west, x);
      south = Math.min(south, y);
      east = Math.max(east, x);
      north = Math.max(north, y);
      return;
    }
    for (const c of coords as number[][]) visit(c);
  };

  switch (g.type) {
    case "Point":
      visit(g.coordinates);
      break;
    case "MultiPoint":
    case "LineString":
      visit(g.coordinates);
      break;
    case "MultiLineString":
    case "Polygon":
      visit(g.coordinates);
      break;
    case "MultiPolygon":
      for (const poly of g.coordinates) visit(poly);
      break;
    case "GeometryCollection":
      for (const child of g.geometries) {
        const box = featureBBox({
          ...feature,
          geometry: child,
        });
        if (!box) continue;
        west = Math.min(west, box[0]);
        south = Math.min(south, box[1]);
        east = Math.max(east, box[2]);
        north = Math.max(north, box[3]);
      }
      break;
  }

  if (!Number.isFinite(west)) return null;
  return [west, south, east, north];
}

function featureCenter(feature: GeoFeature): [number, number] {
  const box = featureBBox(feature);
  if (!box) return [0, 0];
  return [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2];
}

/** In-memory Flatbush index per vector layer (not persisted). */
export class SpatialIndex {
  private layers = new Map<string, LayerIndexState>();

  async build(
    layerId: string,
    features: GeoFeature[],
    revision = 0,
  ): Promise<void> {
    const items: Array<{
      id: string;
      bbox: BBox;
      center: [number, number];
    }> = [];

    for (const f of features) {
      const bbox = featureBBox(f);
      if (!bbox) continue;
      items.push({ id: f.id, bbox, center: featureCenter(f) });
    }

    if (items.length === 0) {
      this.layers.delete(layerId);
      return;
    }

    const bush = new Flatbush(items.length);
    const ids: string[] = [];
    const centers: [number, number][] = [];

    for (const item of items) {
      bush.add(item.bbox[0], item.bbox[1], item.bbox[2], item.bbox[3]);
      ids.push(item.id);
      centers.push(item.center);
    }
    bush.finish();

    this.layers.set(layerId, {
      revision,
      bush,
      ids,
      centers,
      featureCount: ids.length,
    });
  }

  async rebuildIfStale(
    layerId: string,
    revision: number,
    features: GeoFeature[],
  ): Promise<void> {
    const existing = this.layers.get(layerId);
    if (existing?.revision === revision) return;
    await this.build(layerId, features, revision);
  }

  getFeatureCount(layerId: string): number {
    return this.layers.get(layerId)?.featureCount ?? 0;
  }

  queryBBox(layerId: string, bbox: BBox): string[] {
    const state = this.layers.get(layerId);
    if (!state) return [];
    const hits = state.bush.search(bbox[0], bbox[1], bbox[2], bbox[3]);
    return hits.map((i) => state.ids[i]!);
  }

  queryViewport(layerId: string, bounds: BBox): string[] {
    return this.queryBBox(layerId, bounds);
  }

  nearest(layerId: string, point: [number, number], k = 1): string[] {
    const state = this.layers.get(layerId);
    if (!state) return [];
    const hits = state.bush.neighbors(point[0], point[1], k);
    return hits.map((i) => state.ids[i]!);
  }

  hitTest(
    layerId: string,
    point: [number, number],
    tolerancePx: number,
    map: {
      project: (lngLat: { lng: number; lat: number }) => { x: number; y: number };
      unproject: (point: [number, number]) => { lng: number; lat: number };
    },
  ): string | null {
    const state = this.layers.get(layerId);
    if (!state) return null;

    const projected = map.project({ lng: point[0], lat: point[1] });
    const sw = map.unproject([projected.x - tolerancePx, projected.y + tolerancePx]);
    const ne = map.unproject([projected.x + tolerancePx, projected.y - tolerancePx]);
    const minX = Math.min(sw.lng, ne.lng);
    const minY = Math.min(sw.lat, ne.lat);
    const maxX = Math.max(sw.lng, ne.lng);
    const maxY = Math.max(sw.lat, ne.lat);

    const hits = state.bush.search(minX, minY, maxX, maxY);
    if (!hits.length) return null;

    let bestId: string | null = null;
    let bestDist = Infinity;
    for (const idx of hits) {
      const center = state.centers[idx];
      if (!center) continue;
      const dx = center[0] - point[0];
      const dy = center[1] - point[1];
      const d2 = dx * dx + dy * dy;
      if (d2 < bestDist) {
        bestDist = d2;
        bestId = state.ids[idx] ?? null;
      }
    }
    return bestId;
  }

  destroy(layerId: string): void {
    this.layers.delete(layerId);
  }
}

/** Shared registry used by map sync and hit-testing. */
export const spatialIndex = new SpatialIndex();
