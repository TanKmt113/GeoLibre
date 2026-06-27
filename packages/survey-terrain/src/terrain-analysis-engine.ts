import type { createEventBus } from "@survey/core";
import type {
  TerrainAnalysisWorkerRequest,
  TerrainAnalysisWorkerResponse,
} from "@survey/workers";
import { computeLineOfSight, type LineOfSightResult } from "./analysis/line-of-sight.js";
import { maskToRgba, serializeDemGrid } from "./analysis/grid-utils.js";
import { computeViewshed } from "./analysis/viewshed.js";
import { computeWatershed } from "./analysis/watershed.js";
import type { TerrainEngine } from "./terrain-engine.js";

export type TerrainAnalysisOp =
  | "viewshed"
  | "los"
  | "watershed"
  | "flow"
  | "slope"
  | "aspect";

export interface TerrainAnalysisJobRequest {
  op: TerrainAnalysisOp;
  terrainLayerId: string;
  params: Record<string, unknown>;
}

export interface TerrainAnalysisOverlay {
  id: string;
  jobId: string;
  op: TerrainAnalysisOp;
  rgba: Uint8Array;
  width: number;
  height: number;
  bounds: [number, number, number, number];
}

export interface TerrainAnalysisResult {
  jobId: string;
  op: TerrainAnalysisOp;
  resultLayerId: string;
  overlay?: TerrainAnalysisOverlay;
  los?: LineOfSightResult;
}

export interface TerrainAnalysisEngineDeps {
  bus: ReturnType<typeof createEventBus>;
  terrain: TerrainEngine;
  workerUrl?: string;
}

interface JobState {
  cancelled: boolean;
}

export class TerrainAnalysisEngine {
  private jobs = new Map<string, JobState>();
  private results = new Map<string, TerrainAnalysisResult>();
  private overlays = new Map<string, TerrainAnalysisOverlay>();
  private workers = new Map<string, Worker>();

  constructor(private readonly deps: TerrainAnalysisEngineDeps) {}

  async run(request: TerrainAnalysisJobRequest): Promise<{ jobId: string }> {
    const grid = this.deps.terrain.getGrid(request.terrainLayerId);
    if (!grid) throw new Error(`Unknown terrain layer: ${request.terrainLayerId}`);

    const jobId = crypto.randomUUID();
    this.jobs.set(jobId, { cancelled: false });
    this.deps.bus.publish("terrain.analysis.progress", { jobId, percent: 0 });

    const useWorker =
      this.deps.workerUrl != null && grid.width * grid.height > 128 * 128;

    try {
      if (request.op === "los") {
        const from = request.params.from as [number, number, number];
        const to = request.params.to as [number, number, number];
        const los = useWorker
          ? await this.runLosInWorker(jobId, grid.id, from, to)
          : computeLineOfSight(grid, from, to);
        const result: TerrainAnalysisResult = {
          jobId,
          op: "los",
          resultLayerId: `los-${jobId.slice(0, 8)}`,
          los,
        };
        this.results.set(jobId, result);
        this.deps.bus.publish("terrain.analysis.progress", { jobId, percent: 100 });
        this.deps.bus.publish("terrain.analysis.completed", {
          jobId,
          resultLayerId: result.resultLayerId,
        });
        return { jobId };
      }

      let mask: Uint8Array;
      if (request.op === "viewshed") {
        const observer = request.params.observer as [number, number, number];
        const radiusM = Number(request.params.radiusM ?? 2000);
        if (useWorker) {
          mask = await this.runMaskInWorker(jobId, "viewshed", grid, {
            observer,
            radiusM,
          });
        } else {
          const out = computeViewshed(
            grid,
            observer,
            radiusM,
            (percent) =>
              this.deps.bus.publish("terrain.analysis.progress", { jobId, percent }),
            () => this.jobs.get(jobId)?.cancelled ?? false,
          );
          mask = out.visible;
        }
      } else if (request.op === "watershed") {
        const pourPoint = request.params.pourPoint as [number, number];
        if (useWorker) {
          mask = await this.runMaskInWorker(jobId, "watershed", grid, { pourPoint });
        } else {
          mask = computeWatershed(
            grid,
            pourPoint,
            (percent) =>
              this.deps.bus.publish("terrain.analysis.progress", { jobId, percent }),
            () => this.jobs.get(jobId)?.cancelled ?? false,
          );
        }
      } else {
        throw new Error(`Unsupported terrain analysis op: ${request.op}`);
      }

      const rgba = maskToRgba(mask, grid.width, grid.height);
      const resultLayerId = `ta-${jobId.slice(0, 8)}`;
      const overlay: TerrainAnalysisOverlay = {
        id: resultLayerId,
        jobId,
        op: request.op,
        rgba,
        width: grid.width,
        height: grid.height,
        bounds: grid.bounds,
      };
      this.overlays.set(resultLayerId, overlay);
      const result: TerrainAnalysisResult = {
        jobId,
        op: request.op,
        resultLayerId,
        overlay,
      };
      this.results.set(jobId, result);
      this.deps.bus.publish("terrain.analysis.progress", { jobId, percent: 100 });
      this.deps.bus.publish("terrain.analysis.completed", { jobId, resultLayerId });
      return { jobId };
    } finally {
      this.jobs.delete(jobId);
    }
  }

  cancel(jobId: string): void {
    const job = this.jobs.get(jobId);
    if (job) job.cancelled = true;
    const worker = this.workers.get(jobId);
    worker?.postMessage({ type: "cancel", jobId } satisfies TerrainAnalysisWorkerRequest);
  }

  getResult(jobId: string): TerrainAnalysisResult | null {
    return this.results.get(jobId) ?? null;
  }

  getActiveOverlays(): TerrainAnalysisOverlay[] {
    return [...this.overlays.values()];
  }

  clearOverlay(resultLayerId: string): void {
    this.overlays.delete(resultLayerId);
  }

  private async runMaskInWorker(
    jobId: string,
    op: "viewshed" | "watershed",
    grid: NonNullable<ReturnType<TerrainEngine["getGrid"]>>,
    params: Record<string, unknown>,
  ): Promise<Uint8Array> {
    const serialized = serializeDemGrid(grid);
    const request: TerrainAnalysisWorkerRequest =
      op === "viewshed"
        ? {
            type: "viewshed",
            jobId,
            layerId: grid.id,
            grid: serialized,
            observer: params.observer as [number, number, number],
            radiusM: Number(params.radiusM ?? 2000),
          }
        : {
            type: "watershed",
            jobId,
            layerId: grid.id,
            grid: serialized,
            pourPoint: params.pourPoint as [number, number],
          };

    const response = await this.postWorker(request, serialized.elevations.buffer);
    if (response.type === "error") throw new Error(response.message);
    if (response.type !== "mask-ready") {
      throw new Error("Unexpected worker response");
    }
    return new Uint8Array(response.mask);
  }

  private async runLosInWorker(
    jobId: string,
    layerId: string,
    from: [number, number, number],
    to: [number, number, number],
  ): Promise<LineOfSightResult> {
    const grid = this.deps.terrain.getGrid(layerId);
    if (!grid) throw new Error(`Unknown terrain layer: ${layerId}`);
    const serialized = serializeDemGrid(grid);
    const response = await this.postWorker(
      {
        type: "line-of-sight",
        jobId,
        layerId,
        grid: serialized,
        from,
        to,
      },
      serialized.elevations.buffer,
    );
    if (response.type === "error") throw new Error(response.message);
    if (response.type !== "los-result") throw new Error("Unexpected worker response");
    return {
      clear: response.clear,
      obstruction: response.obstruction,
      samples: response.samples ?? 0,
    };
  }

  private postWorker(
    request: TerrainAnalysisWorkerRequest,
    transfer?: ArrayBuffer,
  ): Promise<TerrainAnalysisWorkerResponse> {
    if (!this.deps.workerUrl) {
      return Promise.reject(new Error("Terrain analysis worker URL not configured"));
    }

    return new Promise((resolve, reject) => {
      const worker = new Worker(this.deps.workerUrl!, { type: "module" });
      this.workers.set(request.jobId, worker);

      const onMessage = (ev: MessageEvent<TerrainAnalysisWorkerResponse>) => {
        const msg = ev.data;
        if (msg.jobId !== request.jobId) return;
        if (msg.type === "progress") {
          this.deps.bus.publish("terrain.analysis.progress", {
            jobId: msg.jobId,
            percent: msg.percent,
          });
          return;
        }
        worker.removeEventListener("message", onMessage);
        worker.terminate();
        this.workers.delete(request.jobId);
        resolve(msg);
      };

      worker.addEventListener("message", onMessage);
      worker.onerror = () => {
        worker.terminate();
        this.workers.delete(request.jobId);
        reject(new Error("Terrain analysis worker failed"));
      };

      if (transfer) {
        worker.postMessage(request, [transfer]);
      } else {
        worker.postMessage(request);
      }
    });
  }
}

export function createTerrainAnalysisStack(
  bus: ReturnType<typeof createEventBus>,
  terrain: TerrainEngine,
  workerUrl?: string,
) {
  const engine = new TerrainAnalysisEngine({ bus, terrain, workerUrl });
  return { engine };
}
