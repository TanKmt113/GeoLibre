/// <reference lib="webworker" />
import type { ProcessingResponse } from "@survey/workers";
import type { CogoOp } from "@survey/cogo";
import { runCogoOp } from "@survey/cogo/operations";

function post(msg: ProcessingResponse): void {
  self.postMessage(msg);
}

self.onmessage = (event: MessageEvent) => {
  const msg = event.data;
  if (msg.kind === "cogo-run") {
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
    const result = runCogoOp(op as CogoOp, input);
    post({ kind: "progress", jobId, percent: 95, stage: "complete" });
    post({ kind: "complete", jobId, result });
  } catch (e) {
    post({
      kind: "error",
      jobId,
      code: "COGO_FAILED",
      message: e instanceof Error ? e.message : String(e),
    });
  }
}
