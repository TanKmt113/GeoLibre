import type { EventBus, GeometryEngineContract, SurveyEventMap } from "@survey/core";
import type { WorkerManager } from "@survey/workers";
import { estimateWorkload, runGeometryOperation } from "./operations/index.js";
import type { GeometryInputMap, GeometryOp, MeasurementResult } from "./types.js";

const FEATURE_THRESHOLD = 50;
const VERTEX_THRESHOLD = 500;

/** Turf-backed geometry engine with worker offload for heavy workloads. */
export class GeometryEngine implements GeometryEngineContract {
  constructor(
    private workers: WorkerManager,
    private bus?: EventBus<SurveyEventMap>,
  ) {}

  /** Legacy engine-registry entry point. */
  async run(
    op: string,
    input: GeoJSON.Geometry | GeoJSON.FeatureCollection,
    options?: Record<string, unknown>,
  ): Promise<unknown> {
    const typed = this.coerceInput(op as GeometryOp, input, options);
    return this.runOp(op as GeometryOp, typed);
  }

  async runOp<T extends GeometryOp>(
    op: T,
    input: GeometryInputMap[T],
  ): Promise<MeasurementResult> {
    const jobId = crypto.randomUUID();
    this.bus?.publish("geometry.started", { jobId, op });

    const workload = estimateWorkload(op, input);
    const useWorker =
      workload.featureCount > FEATURE_THRESHOLD ||
      workload.vertexCount > VERTEX_THRESHOLD;

    try {
      let result: MeasurementResult;
      if (useWorker) {
        result = (await this.workers.postProcessing("geometry", {
          kind: "geometry-run",
          jobId,
          op,
          input,
        })) as MeasurementResult;
      } else {
        result = runGeometryOperation(op, input);
      }

      this.bus?.publish("geometry.completed", { jobId, op, result });
      return result;
    } catch (e) {
      const message = e instanceof Error ? e.message : "Geometry operation failed";
      this.bus?.publish("geometry.failed", { jobId, message });
      throw e;
    }
  }

  private coerceInput<T extends GeometryOp>(
    op: T,
    input: GeoJSON.Geometry | GeoJSON.FeatureCollection,
    options?: Record<string, unknown>,
  ): GeometryInputMap[T] {
    if (op === "buffer") {
      return {
        geometry: input.type === "FeatureCollection" ? input.features[0]!.geometry! : input,
        distance: Number(options?.distance ?? 1),
        units: (options?.units as GeometryInputMap["buffer"]["units"]) ?? "kilometers",
      } as GeometryInputMap[T];
    }
    if (op === "area" && input.type !== "FeatureCollection") {
      return { geometry: input as GeoJSON.Polygon | GeoJSON.MultiPolygon } as GeometryInputMap[T];
    }
    if (op === "centroid" || op === "envelope") {
      const geometry =
        input.type === "FeatureCollection"
          ? input.features[0]?.geometry ?? null
          : input;
      if (!geometry) throw new Error("No geometry for operation");
      return { geometry } as GeometryInputMap[T];
    }
    throw new Error(`Use runOp with typed input for operation: ${op}`);
  }
}
