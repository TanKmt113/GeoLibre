import type { EventBus, SurveyEventMap } from "@survey/core";
import type { WorkerManager } from "@survey/workers";
import { CogoEngine } from "./cogo-engine.js";

export function createCogoStack(
  workers: WorkerManager,
  bus?: EventBus<SurveyEventMap>,
) {
  const engine = new CogoEngine(workers, bus);
  return { engine };
}
