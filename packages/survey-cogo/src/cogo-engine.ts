import type { EventBus, SurveyEventMap } from "@survey/core";
import { useCogoStore } from "@survey/core";
import type { WorkerManager } from "@survey/workers";
import type { CogoOp, CogoResult, CogoValidation } from "./types.js";
import { estimateCogoWorkload, runCogoOp, validateCogoOp } from "./operations/index.js";

const WORKER_LEG_THRESHOLD = 100;

export class CogoEngine {
  constructor(
    private workers: WorkerManager,
    private bus?: EventBus<SurveyEventMap>,
  ) {}

  validate(op: CogoOp, input: Record<string, unknown>): CogoValidation {
    return validateCogoOp(op, input);
  }

  async run(op: CogoOp, input: Record<string, unknown>): Promise<CogoResult> {
    const validation = this.validate(op, input);
    if (!validation.valid) {
      const message = validation.errors.map((e) => e.message).join("; ");
      throw new Error(message || "Invalid COGO input");
    }

    const jobId = crypto.randomUUID();
    const workload = estimateCogoWorkload(op, input);
    const useWorker = workload.legCount > WORKER_LEG_THRESHOLD;

    try {
      let result: CogoResult;
      if (useWorker) {
        result = (await this.workers.postProcessing("cogo", {
          kind: "cogo-run",
          jobId,
          op,
          input,
        })) as CogoResult;
      } else {
        result = runCogoOp(op, input);
      }

      useCogoStore.getState().upsertJob({
        id: jobId,
        operation: op,
        status: "completed",
        createdAt: Date.now(),
        metrics: result.metrics,
        input,
        result: result as unknown as Record<string, unknown>,
      });

      this.bus?.publish("cogo.completed", {
        jobId,
        op,
        metrics: result.metrics,
      });

      return result;
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      useCogoStore.getState().upsertJob({
        id: jobId,
        operation: op,
        status: "failed",
        createdAt: Date.now(),
        error: message,
      });
      this.bus?.publish("cogo.failed", {
        jobId,
        code: "COGO_FAILED",
        message,
      });
      throw e;
    }
  }
}
