/// <reference lib="webworker" />
import type { ProcessingResponse } from "@survey/workers";
import type { GeometryOp } from "@survey/geometry";
import { runGeometryOperation } from "@survey/geometry/operations";

self.onmessage = (event: MessageEvent) => {
  const msg = event.data;
  if (msg.kind === "geometry-run") {
    try {
      const result = runGeometryOperation(
        msg.op as GeometryOp,
        msg.input,
      );
      post({
        kind: "complete",
        jobId: msg.jobId,
        result,
      } satisfies ProcessingResponse);
    } catch (e) {
      post({
        kind: "error",
        jobId: msg.jobId,
        code: "GEOMETRY_ERROR",
        message: e instanceof Error ? e.message : "Geometry operation failed",
      });
    }
  }
};

function post(msg: ProcessingResponse): void {
  self.postMessage(msg);
}
