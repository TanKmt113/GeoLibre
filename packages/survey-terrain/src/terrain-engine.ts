import type { createEventBus } from "@survey/core";
import type { TerrainDerivativeMode, TerrainModel, ProfileSample } from "./types.js";
import { loadDemGrid, demToTerrainRgbCanvas, type DemGrid } from "./dem-loader.js";
import { computeDerivative } from "./derivatives.js";
import { bandToGrayscaleCanvas } from "./contours.js";
import { sampleElevation as sampleGridElevation } from "./elevation-query.js";
import { resampleProfile } from "./profile.js";

export interface OpenTerrainRequest {
  uri: string | File;
  name?: string;
  verticalExaggeration?: number;
}

interface TerrainEntry {
  model: TerrainModel;
  grid: DemGrid;
  derivative: TerrainDerivativeMode;
  contourInterval?: number;
  terrainRgbUrl?: string;
  derivativeUrl?: string;
}

export interface TerrainEngineDeps {
  bus: ReturnType<typeof createEventBus>;
  runWorker?: <T>(request: Record<string, unknown>) => Promise<T>;
}

export class TerrainEngine {
  readonly status = "ready" as const;
  private entries = new Map<string, TerrainEntry>();

  constructor(private readonly deps: TerrainEngineDeps) {}

  async open(request: OpenTerrainRequest): Promise<TerrainModel> {
    const layerId = `terrain-${crypto.randomUUID().slice(0, 8)}`;
    this.deps.bus.publish("terrain.open.progress", { layerId, percent: 0 });
    const grid = await loadDemGrid(request.uri, layerId);
    const model: TerrainModel = {
      id: layerId,
      name: request.name ?? (request.uri instanceof File ? request.uri.name : "DEM"),
      demUri: grid.uri,
      resolutionM: Math.max(grid.resX, grid.resY),
      bounds: grid.bounds,
      verticalExaggeration: request.verticalExaggeration ?? 1,
      crs: grid.crs,
    };
    const canvas = demToTerrainRgbCanvas(grid);
    const terrainRgbUrl = canvas.toDataURL("image/png");
    this.entries.set(layerId, {
      model,
      grid,
      derivative: "none",
      terrainRgbUrl,
    });
    this.deps.bus.publish("terrain.open.progress", { layerId, percent: 100 });
    return model;
  }

  getModel(layerId: string): TerrainModel | null {
    return this.entries.get(layerId)?.model ?? null;
  }

  getGrid(layerId: string): DemGrid | null {
    return this.entries.get(layerId)?.grid ?? null;
  }

  getTerrainRgbUrl(layerId: string): string | null {
    return this.entries.get(layerId)?.terrainRgbUrl ?? null;
  }

  getDerivativeUrl(layerId: string): string | null {
    return this.entries.get(layerId)?.derivativeUrl ?? null;
  }

  getDerivative(layerId: string): TerrainDerivativeMode {
    return this.entries.get(layerId)?.derivative ?? "none";
  }

  async sampleElevation(
    layerId: string,
    lngLat: [number, number],
  ): Promise<number | null> {
    const grid = this.entries.get(layerId)?.grid;
    if (!grid) return null;
    return sampleGridElevation(grid, lngLat);
  }

  async profile(
    layerId: string,
    line: GeoJSON.LineString,
    stepM: number,
  ): Promise<ProfileSample[]> {
    const entry = this.entries.get(layerId);
    if (!entry) return [];
    const samples = resampleProfile(entry.grid, line.coordinates, stepM);
    this.deps.bus.publish("terrain.profile.completed", {
      layerId,
      sampleCount: samples.length,
    });
    return samples;
  }

  setDerivative(
    layerId: string,
    derivative: TerrainDerivativeMode,
    options?: { contourInterval?: number; zFactor?: number },
  ): void {
    const entry = this.entries.get(layerId);
    if (!entry) return;
    entry.derivative = derivative;
    entry.contourInterval = options?.contourInterval;
    if (derivative === "none") {
      entry.derivativeUrl = undefined;
      return;
    }
    const band = computeDerivative(entry.grid, derivative, {
      contourInterval: options?.contourInterval,
      zFactor: options?.zFactor,
    });
    const canvas = bandToGrayscaleCanvas(
      band,
      entry.grid.width,
      entry.grid.height,
      entry.grid.nodata,
    );
    entry.derivativeUrl = canvas.toDataURL("image/png");
    this.deps.bus.publish("terrain.derivative.updated", { layerId, derivative });
  }

  close(layerId: string): void {
    this.entries.delete(layerId);
  }
}
