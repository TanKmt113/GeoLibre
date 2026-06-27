import type { EventBus, SurveyEventMap } from "@survey/core";
import type { WorkerManager } from "@survey/workers";
import { SnapEngine } from "./snap-engine.js";

export function createSnapStack(_workers: WorkerManager, bus?: EventBus<SurveyEventMap>) {
  const engine = new SnapEngine(bus);
  return { engine };
}
