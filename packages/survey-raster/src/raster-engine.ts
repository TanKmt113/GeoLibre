import type { CacheManager } from "@survey/cache";
import type { TileScheduler } from "@survey/tiles";
import type { createEventBus } from "@survey/core";
import { bandComposite } from "./analysis/band-composite.js";
import type { DisplayParams } from "./analysis/display-params.js";
import { applyDisplayParams } from "./analysis/display-params.js";
import {
  computeIndexRaster,
  indexToRgba,
} from "./analysis/indices.js";
import {
  parseRasterExpression,
  rasterFromExpression,
} from "./analysis/expression-parser.js";
import { computeBandStatistics, computeHistogram } from "./analysis/statistics.js";
import { CogReader } from "./cog/reader.js";
import { rasterTileCacheKey } from "./cog/tile-pyramid.js";
import type { COGSource, RasterAnalysisRecipe } from "./types.js";

export interface BandStatistics {
  min: number;
  max: number;
  mean: number;
  stddev: number;
}

export interface Histogram {
  bins: number[];
  counts: number[];
}

interface OpenSource {
  reader: CogReader;
  meta: COGSource;
}

interface AnalysisOutput {
  meta: COGSource;
  rgba: Uint8Array;
  width: number;
  height: number;
}

export interface RasterWorkerBridge {
  analyzeInWorker?(
    recipe: Record<string, unknown>,
    bands: Float32Array[],
    width: number,
    height: number,
  ): Promise<{ rgba: Uint8Array; width: number; height: number }>;
  histogramInWorker?(
    values: Float32Array,
    bins: number,
  ): Promise<Histogram>;
}

export interface RasterEngineDeps {
  bus: ReturnType<typeof createEventBus>;
  cache: CacheManager;
  scheduler: TileScheduler;
  decodeTile?: (buffer: ArrayBuffer) => Promise<ArrayBuffer>;
  workers?: RasterWorkerBridge;
}

export class RasterEngine {
  readonly status = "ready" as const;
  private sources = new Map<string, OpenSource>();
  private analysisOutputs = new Map<string, AnalysisOutput>();
  private displayParams = new Map<string, DisplayParams>();

  constructor(private readonly deps: RasterEngineDeps) {}

  async open(uri: string | File): Promise<COGSource> {
    const sourceId = `cog-${crypto.randomUUID().slice(0, 8)}`;
    this.deps.bus.publish("raster.open.progress", { sourceId, percent: 0 });
    const reader = new CogReader();
    const meta = await reader.open(uri, sourceId);
    this.sources.set(sourceId, { reader, meta });
    this.deps.bus.publish("raster.open.progress", { sourceId, percent: 100 });
    return meta;
  }

  async readTile(
    sourceId: string,
    z: number,
    x: number,
    y: number,
  ): Promise<ArrayBuffer> {
    const analysis = this.analysisOutputs.get(sourceId);
    if (analysis && z === 0 && x === 0 && y === 0) {
      const params = this.displayParams.get(sourceId);
      const rgba = params
        ? applyDisplayParams(analysis.rgba, params)
        : analysis.rgba;
      return rgba.buffer.slice(
        rgba.byteOffset,
        rgba.byteOffset + rgba.byteLength,
      ) as ArrayBuffer;
    }

    const cacheKey = rasterTileCacheKey(sourceId, z, x, y);
    const cached = await this.deps.cache.get(cacheKey);
    if (cached) {
      this.deps.bus.publish("raster.tile.loaded", {
        sourceId,
        tileKey: `${z}/${x}/${y}`,
      });
      return cached;
    }

    const entry = this.sources.get(sourceId);
    if (!entry) throw new Error(`Unknown raster source: ${sourceId}`);

    this.deps.scheduler.enqueue({
      id: cacheKey,
      layerId: sourceId,
      tileKey: `${z}/${x}/${y}`,
      priority: z,
      status: "queued",
      cacheKey,
    });

    let rgba = await entry.reader.readTileRgba(z, x, y);
    const params = this.displayParams.get(sourceId);
    if (params) rgba = applyDisplayParams(rgba, params);

    const raw = rgba.buffer.slice(
      rgba.byteOffset,
      rgba.byteOffset + rgba.byteLength,
    ) as ArrayBuffer;

    const payload = this.deps.decodeTile
      ? await this.deps.decodeTile(raw)
      : raw;

    await this.deps.cache.putRasterTile(cacheKey, payload);
    this.deps.bus.publish("raster.tile.loaded", {
      sourceId,
      tileKey: `${z}/${x}/${y}`,
    });
    return payload;
  }

  async getStatistics(
    sourceId: string,
    band: number,
  ): Promise<BandStatistics> {
    const entry = this.sources.get(sourceId);
    if (!entry) {
      const meta = this.analysisOutputs.get(sourceId)?.meta;
      const b = meta?.bands[band];
      return { min: b?.min ?? 0, max: b?.max ?? 255, mean: 128, stddev: 32 };
    }
    const overview = await entry.reader.readOverviewBands();
    const plane = overview.bands[band];
    if (!plane) return { min: 0, max: 0, mean: 0, stddev: 0 };
    return computeBandStatistics(plane, overview.nodata);
  }

  async getHistogram(
    sourceId: string,
    band: number,
    bins = 256,
  ): Promise<Histogram> {
    const entry = this.sources.get(sourceId);
    if (!entry) return { bins: [], counts: [] };
    const overview = await entry.reader.readOverviewBands();
    const plane = overview.bands[band];
    if (!plane) return { bins: [], counts: [] };
    if (this.deps.workers?.histogramInWorker) {
      return this.deps.workers.histogramInWorker(plane, bins);
    }
    return computeHistogram(plane, bins, overview.nodata);
  }

  async applyRecipe(
    sourceId: string,
    recipe: RasterAnalysisRecipe,
  ): Promise<string> {
    const entry = this.sources.get(sourceId);
    if (!entry) throw new Error(`Unknown raster source: ${sourceId}`);

    const overview = await entry.reader.readOverviewBands();
    const pixels = overview.width * overview.height;
    let rgba: Uint8Array;

    if (
      recipe.operation === "ndvi" ||
      recipe.operation === "ndwi" ||
      recipe.operation === "ndbi"
    ) {
      const values = computeIndexRaster(
        recipe.operation,
        overview.bands,
        recipe.bandIndices,
        pixels,
        overview.nodata,
      );
      rgba = indexToRgba(values, overview.width, overview.height);
    } else if (recipe.operation === "custom" && recipe.bandIndices.length >= 3) {
      rgba = bandComposite(
        overview.bands,
        recipe.bandIndices as [number, number, number],
        overview.width,
        overview.height,
        undefined,
        overview.nodata,
      );
    } else {
      throw new Error(`Unsupported recipe: ${recipe.operation}`);
    }

    return this.storeAnalysisOutput(sourceId, recipe.name, rgba, overview, entry.meta);
  }

  async evaluateExpression(
    sourceId: string,
    expression: string,
  ): Promise<string> {
    const entry = this.sources.get(sourceId);
    if (!entry) throw new Error(`Unknown raster source: ${sourceId}`);
    const ast = parseRasterExpression(expression);
    const overview = await entry.reader.readOverviewBands();
    const pixels = overview.width * overview.height;
    const values = rasterFromExpression(
      ast,
      overview.bands,
      pixels,
      overview.nodata,
    );
    const rgba = indexToRgba(values, overview.width, overview.height);
    return this.storeAnalysisOutput(
      sourceId,
      `expr:${expression.slice(0, 24)}`,
      rgba,
      overview,
      entry.meta,
    );
  }

  setDisplayParams(layerId: string, params: DisplayParams): void {
    this.displayParams.set(layerId, params);
    this.deps.bus.publish("raster.display.updated", { layerId });
  }

  getDisplayParams(layerId: string): DisplayParams | undefined {
    return this.displayParams.get(layerId);
  }

  close(sourceId: string): void {
    const entry = this.sources.get(sourceId);
    entry?.reader.close();
    this.sources.delete(sourceId);
    this.analysisOutputs.delete(sourceId);
    this.displayParams.delete(sourceId);
    this.deps.scheduler.cancelLayer(sourceId);
  }

  getSource(sourceId: string): COGSource | undefined {
    return (
      this.analysisOutputs.get(sourceId)?.meta ??
      this.sources.get(sourceId)?.meta
    );
  }

  private storeAnalysisOutput(
    parentSourceId: string,
    label: string,
    rgba: Uint8Array,
    overview: { width: number; height: number },
    parent: COGSource,
  ): string {
    const outputId = `analysis-${crypto.randomUUID().slice(0, 8)}`;
    const meta: COGSource = {
      id: outputId,
      uri: `${parent.uri}::${label}`,
      width: overview.width,
      height: overview.height,
      bands: [{ index: 0, min: -1, max: 1, colorInterp: "gray" }],
      tileSize: overview.width,
      overviews: [1],
      bounds: parent.bounds,
      crs: parent.crs,
    };
    this.analysisOutputs.set(outputId, {
      meta,
      rgba,
      width: overview.width,
      height: overview.height,
    });
    this.deps.bus.publish("raster.analysis.completed", {
      sourceId: parentSourceId,
      outputLayerId: outputId,
      recipe: label,
    });
    return outputId;
  }
}
