import type { EventBus, SurveyEventMap } from "@survey/core";
import { ReportEngine, type ReportEngineDeps } from "./report-engine.js";

export function createReportStack(
  bus: EventBus<SurveyEventMap>,
  deps: Omit<ReportEngineDeps, "bus">,
) {
  const engine = new ReportEngine({ ...deps, bus });
  return { engine };
}
