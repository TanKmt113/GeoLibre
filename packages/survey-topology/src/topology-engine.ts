import type { EventBus, SurveyEventMap } from "@survey/core";
import type { WorkerManager } from "@survey/workers";
import { estimateTopologyWorkload, runTopologyOp } from "./operations/index.js";
import type { TopologyInputMap, TopologyOp, TopologyResult } from "./types.js";

const FEATURE_THRESHOLD = 50;

/** JSTS-backed topology engine with worker offload for heavy workloads. */
export class TopologyEngine {
  constructor(
    private workers: WorkerManager,
    private bus?: EventBus<SurveyEventMap>,
  ) {}

  async run<T extends TopologyOp>(
    op: T,
    input: TopologyInputMap[T],
  ): Promise<TopologyResult> {
    const jobId = crypto.randomUUID();
    const workload = estimateTopologyWorkload(op, input);
    const useWorker = workload.featureCount > FEATURE_THRESHOLD;

    this.bus?.publish("topology.started", { jobId, op });

    try {
      let result: TopologyResult;
      if (useWorker) {
        this.bus?.publish("topology.progress", { jobId, percent: 5 });
        result = (await this.workers.postProcessing("topology", {
          kind: "topology-run",
          jobId,
          op,
          input,
        })) as TopologyResult;
      } else {
        result = runTopologyOp(op, input);
      }

      this.bus?.publish("topology.progress", { jobId, percent: 100 });
      this.bus?.publish("topology.completed", {
        jobId,
        outputCount: result.featureCount,
      });
      return result;
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      this.bus?.publish("topology.failed", { jobId, message });
      throw e;
    }
  }
}
