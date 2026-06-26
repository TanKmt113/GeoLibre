import type { EventBus, SurveyEventMap } from "@survey/core";
import type { WorkerManager } from "@survey/workers";
import { ValidationEngine } from "./validation-engine.js";

export { ValidationEngine } from "./validation-engine.js";
export type { ValidateLayerInput } from "./validation-engine.js";
export { runValidationRules } from "./rules/index.js";
export type { ValidationContext, RuleInput } from "./types.js";

export function createValidationStack(
  workers: WorkerManager,
  bus?: EventBus<SurveyEventMap>,
) {
  const engine = new ValidationEngine(workers, bus);
  return { engine };
}
