import type { EventBus, SurveyEventMap } from "@survey/core";
import type { WorkerManager } from "@survey/workers";
import { TopologyEngine } from "./topology-engine.js";

export function createTopologyStack(
  workers: WorkerManager,
  bus?: EventBus<SurveyEventMap>,
) {
  const engine = new TopologyEngine(workers, bus);
  return { engine };
}
