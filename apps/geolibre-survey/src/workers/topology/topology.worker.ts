/// <reference lib="webworker" />
import type { ProcessingResponse } from "@survey/workers";
import type { TopologyOp } from "@survey/topology";
import { runTopologyOp } from "@survey/topology/operations";

function post(msg: ProcessingResponse): void {
  self.postMessage(msg);
}

self.onmessage = (event: MessageEvent) => {
  const msg = event.data;
  if (msg.kind === "topology-run") {
    void runJob(msg.jobId, msg.op, msg.input);
  }
};

async function runJob(
  jobId: string,
  op: string,
  input: Record<string, unknown>,
): Promise<void> {
  try {
    post({ kind: "progress", jobId, percent: 10, stage: op });
    const result = runTopologyOp(op as TopologyOp, input as never);
    post({ kind: "progress", jobId, percent: 95, stage: "complete" });
    post({ kind: "complete", jobId, result });
  } catch (e) {
    post({
      kind: "error",
      jobId,
      code: "TOPOLOGY_FAILED",
      message: e instanceof Error ? e.message : String(e),
    });
  }
}
