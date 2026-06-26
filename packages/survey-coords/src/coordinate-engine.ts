import type {
  EventBus,
  SurveyEventMap,
} from "@survey/core";
import {
  deleteCheckpoint,
  loadCheckpoint,
  saveCheckpoint,
} from "@survey/core";
import type { WorkerManager } from "@survey/workers";
import type { Proj4Transformer } from "./coordinate-transformer.js";
import type { ProjectionRegistry } from "./projection-registry.js";
import type { CrsDetectionResult, TransformFailure } from "./types.js";

export interface BatchTransformInput {
  jobId: string;
  points: Array<{ id?: string; x: number; y: number }>;
  sourceProjectionId: string;
  targetProjectionId: string;
  resumeFrom?: number;
  onProgress?: (percent: number) => void;
}

export interface BatchTransformResult {
  jobId: string;
  points: Array<{ id?: string; x: number; y: number; error?: string }>;
  successCount: number;
  failureCount: number;
  failures: TransformFailure[];
}

const WORKER_THRESHOLD = 1000;
const CHUNK_SIZE = 5000;

/** Coordinate conversion engine — proj4js with worker offload for large batches. */
export class CoordinateEngine {
  constructor(
    private registry: ProjectionRegistry,
    private transformer: Proj4Transformer,
    private workers: WorkerManager,
    private bus?: EventBus<SurveyEventMap>,
  ) {}

  async transform(
    point: [number, number],
    from: string,
    to: string,
  ): Promise<[number, number]> {
    return this.transformer.transform(point, from, to);
  }

  async batchTransform(
    input: BatchTransformInput,
  ): Promise<BatchTransformResult> {
    this.bus?.publish("coords.transformStarted", { jobId: input.jobId });

    const checkpoint = await loadCheckpoint(input.jobId);
    const startAt = input.resumeFrom ?? checkpoint?.cursor ?? 0;
    let successCount = checkpoint?.successCount ?? 0;
    let failureCount = checkpoint?.failureCount ?? 0;
    const failures: TransformFailure[] = [...(checkpoint?.failures ?? [])];
    const transformed: BatchTransformResult["points"] = [];

    const useWorker = input.points.length >= WORKER_THRESHOLD;

    if (useWorker) {
      const workerResult = (await this.workers.postProcessing("transform", {
        kind: "transform-batch",
        jobId: input.jobId,
        sourceProjectionId: input.sourceProjectionId,
        targetProjectionId: input.targetProjectionId,
        points: input.points,
        resumeFrom: startAt,
        defs: this.registry.getProj4Defs(),
      })) as BatchTransformResult;

      await deleteCheckpoint(input.jobId);
      this.bus?.publish("coords.transformCompleted", {
        jobId: input.jobId,
        successCount: workerResult.successCount,
        failureCount: workerResult.failureCount,
      });
      return workerResult;
    }

    for (let i = startAt; i < input.points.length; i += CHUNK_SIZE) {
      const slice = input.points.slice(i, i + CHUNK_SIZE);
      for (const p of slice) {
        try {
          const [x, y] = this.transformer.transform(
            [p.x, p.y],
            input.sourceProjectionId,
            input.targetProjectionId,
          );
          transformed.push({ id: p.id, x, y });
          successCount++;
        } catch (e) {
          const reason = e instanceof Error ? e.message : String(e);
          failures.push({ featureId: p.id, x: p.x, y: p.y, reason });
          transformed.push({ id: p.id, x: p.x, y: p.y, error: reason });
          failureCount++;
        }
      }

      const percent = Math.round(
        ((i + slice.length) / input.points.length) * 100,
      );
      input.onProgress?.(percent);
      this.bus?.publish("coords.transformProgress", {
        jobId: input.jobId,
        percent,
        successCount,
        failureCount,
      });

      await saveCheckpoint({
        jobId: input.jobId,
        cursor: i + slice.length,
        successCount,
        failureCount,
        failures: failures.map((f) => ({
          id: f.featureId,
          reason: f.reason,
        })),
        updatedAt: Date.now(),
      });
    }

    await deleteCheckpoint(input.jobId);

    const result: BatchTransformResult = {
      jobId: input.jobId,
      points: transformed,
      successCount,
      failureCount,
      failures,
    };

    this.bus?.publish("coords.transformCompleted", {
      jobId: input.jobId,
      successCount,
      failureCount,
    });

    return result;
  }

  /** Delegate to CrsDetector via registry heuristics. */
  async detectCrs(
    bounds: [number, number, number, number],
    sample: [number, number][],
    detector: import("./crs-detector.js").CrsDetector,
  ): Promise<CrsDetectionResult> {
    return detector.detectFromBounds(bounds, sample);
  }
}
