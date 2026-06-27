import type { EventBus, SurveyEventMap } from "@survey/core";
import type { WorkerManager } from "@survey/workers";
import { GeometryEngine } from "./geometry-engine.js";

export { GeometryEngine } from "./geometry-engine.js";
export { runGeometryOperation, estimateWorkload } from "./operations/index.js";
export * from "./edit-ops.js";
export * from "./types.js";

export function createGeometryStack(
  workers: WorkerManager,
  bus?: EventBus<SurveyEventMap>,
) {
  const engine = new GeometryEngine(workers, bus);
  return { engine };
}
