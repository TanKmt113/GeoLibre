import { create } from "zustand";
import type { GeoFeature, VectorLayerData } from "../types/features.js";

const CHUNK_SIZE = 5000;

function buildIndex(chunks: GeoFeature[][]): Map<string, { chunk: number; offset: number }> {
  const index = new Map<string, { chunk: number; offset: number }>();
  chunks.forEach((chunk, ci) => {
    chunk.forEach((f, oi) => index.set(f.id, { chunk: ci, offset: oi }));
  });
  return index;
}

export interface FeatureStoreState {
  layers: Map<string, VectorLayerData>;
  setLayerData: (layerId: string, features: GeoFeature[]) => void;
  getLayerData: (layerId: string) => VectorLayerData | undefined;
  getFeature: (layerId: string, featureId: string) => GeoFeature | undefined;
  updateFeatureProperty: (
    layerId: string,
    featureId: string,
    key: string,
    value: unknown,
  ) => void;
  updateFeature: (
    layerId: string,
    featureId: string,
    patch: Partial<Pick<GeoFeature, "geometry" | "properties">>,
  ) => void;
  removeLayerData: (layerId: string) => void;
  clearAll: () => void;
  getFeaturePage: (
    layerId: string,
    offset: number,
    limit: number,
  ) => GeoFeature[];
  getFeatureCount: (layerId: string) => number;
}

function chunkFeatures(features: GeoFeature[]): GeoFeature[][] {
  const chunks: GeoFeature[][] = [];
  for (let i = 0; i < features.length; i += CHUNK_SIZE) {
    chunks.push(features.slice(i, i + CHUNK_SIZE));
  }
  return chunks.length ? chunks : [[]];
}

function countChunkedFeatures(chunks: GeoFeature[][]): number {
  let n = 0;
  for (const chunk of chunks) n += chunk.length;
  return n;
}

export const useFeatureStore = create<FeatureStoreState>()((set, get) => ({
  layers: new Map(),

  setLayerData: (layerId, features) => {
    const tagged = features.map((f) => ({ ...f, layerId }));
    const chunks = chunkFeatures(tagged);
    set((s) => {
      const layers = new Map(s.layers);
      layers.set(layerId, {
        layerId,
        chunks,
        revision: (layers.get(layerId)?.revision ?? 0) + 1,
        index: buildIndex(chunks),
      });
      return { layers };
    });
  },

  getLayerData: (layerId) => get().layers.get(layerId),

  getFeature: (layerId, featureId) => {
    const data = get().layers.get(layerId);
    if (!data) return undefined;
    const index = data.index ?? buildIndex(data.chunks);
    const loc = index.get(featureId);
    if (!loc) return undefined;
    return data.chunks[loc.chunk]?.[loc.offset];
  },

  updateFeatureProperty: (layerId, featureId, key, value) => {
    set((s) => {
      const data = s.layers.get(layerId);
      if (!data) return s;
      const layers = new Map(s.layers);
      const chunks = data.chunks.map((c) => [...c]);
      for (const chunk of chunks) {
        const f = chunk.find((x) => x.id === featureId);
        if (f) {
          f.properties = { ...f.properties, [key]: value };
          break;
        }
      }
      layers.set(layerId, {
        ...data,
        chunks,
        revision: data.revision + 1,
        index: buildIndex(chunks),
      });
      return { layers };
    });
  },

  updateFeature: (layerId, featureId, patch) => {
    set((s) => {
      const data = s.layers.get(layerId);
      if (!data) return s;
      const layers = new Map(s.layers);
      const chunks = data.chunks.map((c) => [...c]);
      let updated = false;
      for (const chunk of chunks) {
        const f = chunk.find((x) => x.id === featureId);
        if (f) {
          if (patch.geometry !== undefined) f.geometry = patch.geometry;
          if (patch.properties !== undefined) {
            f.properties = { ...f.properties, ...patch.properties };
          }
          updated = true;
          break;
        }
      }
      if (!updated) return s;
      layers.set(layerId, {
        ...data,
        chunks,
        revision: data.revision + 1,
        index: buildIndex(chunks),
      });
      return { layers };
    });
  },

  removeLayerData: (layerId) => {
    set((s) => {
      const layers = new Map(s.layers);
      layers.delete(layerId);
      return { layers };
    });
  },

  clearAll: () => set({ layers: new Map() }),

  getFeatureCount: (layerId) => {
    const data = get().layers.get(layerId);
    if (!data) return 0;
    return countChunkedFeatures(data.chunks);
  },

  getFeaturePage: (layerId, offset, limit) => {
    const data = get().layers.get(layerId);
    if (!data || limit <= 0) return [];

    const out: GeoFeature[] = [];
    let skip = offset;
    for (const chunk of data.chunks) {
      if (skip >= chunk.length) {
        skip -= chunk.length;
        continue;
      }
      const start = skip;
      skip = 0;
      for (let i = start; i < chunk.length && out.length < limit; i++) {
        out.push(chunk[i]!);
      }
      if (out.length >= limit) break;
    }
    return out;
  },
}));
