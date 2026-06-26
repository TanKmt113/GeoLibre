/// <reference lib="webworker" />
import type { ProcessingResponse } from "@survey/workers";
import type { GeoFeature } from "@survey/core";
import { runValidationRules } from "@survey/validate/rules";

self.onmessage = (event: MessageEvent) => {
  const msg = event.data;
  if (msg.kind === "validate-layer") {
    try {
      const findings = runValidationRules({
        features: msg.features as GeoFeature[],
        context: {
          layerId: msg.layerId,
          crsAssigned: msg.crsAssigned === true,
        },
      });
      post({
        kind: "complete",
        jobId: msg.jobId,
        result: findings,
      } satisfies ProcessingResponse);
    } catch (e) {
      post({
        kind: "error",
        jobId: msg.jobId,
        code: "VALIDATION_ERROR",
        message: e instanceof Error ? e.message : "Validation failed",
      });
    }
  }
};

function post(msg: ProcessingResponse): void {
  self.postMessage(msg);
}
