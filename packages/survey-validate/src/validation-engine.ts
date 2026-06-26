import type {
  EventBus,
  GeoFeature,
  SurveyEventMap,
  ValidationReport,
} from "@survey/core";
import { useProcessingStore } from "@survey/core";
import type { WorkerManager } from "@survey/workers";
import { runValidationRules } from "./rules/index.js";
import type { ValidationContext } from "./types.js";

const WORKER_THRESHOLD = 500;

export interface ValidateLayerInput {
  layerId: string;
  features: GeoFeature[];
  crsAssigned: boolean;
}

/** Data quality validation orchestrator. */
export class ValidationEngine {
  constructor(
    private workers: WorkerManager,
    private bus?: EventBus<SurveyEventMap>,
  ) {}

  async validateLayer(input: ValidateLayerInput): Promise<ValidationReport> {
    const jobId = crypto.randomUUID();
    const started = performance.now();
    const context: ValidationContext = {
      layerId: input.layerId,
      crsAssigned: input.crsAssigned,
    };

    let findings;
    if (input.features.length > WORKER_THRESHOLD) {
      findings = (await this.workers.postProcessing("validate", {
        kind: "validate-layer",
        jobId,
        layerId: input.layerId,
        features: input.features,
        crsAssigned: input.crsAssigned,
      })) as ValidationReport["findings"];
    } else {
      findings = runValidationRules({ features: input.features, context });
    }

    const report: ValidationReport = {
      id: jobId,
      layerId: input.layerId,
      status: "completed",
      findings,
      scannedCount: input.features.length,
      durationMs: Math.round(performance.now() - started),
    };

    useProcessingStore.getState().upsertValidation(report);
    this.bus?.publish("validation.completed", {
      jobId,
      findingCount: findings.length,
    });

    return report;
  }
}
