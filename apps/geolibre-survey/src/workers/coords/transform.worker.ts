/// <reference lib="webworker" />
import proj4 from "proj4";
import type { ProcessingResponse } from "@survey/workers";

const CHUNK_SIZE = 5000;
let cancelledJobId: string | null = null;

function post(msg: ProcessingResponse): void {
  self.postMessage(msg);
}

function registerDefs(defs: Record<string, string>): void {
  for (const [id, def] of Object.entries(defs)) {
    if (!proj4.defs(id)) proj4.defs(id, def);
  }
}

self.onmessage = (event: MessageEvent) => {
  const msg = event.data;

  if (msg.kind === "cancel") {
    cancelledJobId = msg.jobId;
    return;
  }

  if (msg.kind !== "transform-batch") return;

  const {
    jobId,
    points,
    sourceProjectionId,
    targetProjectionId,
    resumeFrom = 0,
    defs,
  } = msg;

  cancelledJobId = null;
  registerDefs(defs ?? {});

  const fromKey = sourceProjectionId as string;
  const toKey = targetProjectionId as string;
  if (!proj4.defs(fromKey)) proj4.defs(fromKey, defs[fromKey]);
  if (!proj4.defs(toKey)) proj4.defs(toKey, defs[toKey]);

  const transformed: Array<{
    id?: string;
    x: number;
    y: number;
    error?: string;
  }> = [];
  const failures: Array<{ featureId?: string; x: number; y: number; reason: string }> =
    [];
  let successCount = 0;
  let failureCount = 0;

  (async () => {
    try {
      for (let i = resumeFrom; i < points.length; i += CHUNK_SIZE) {
        if (cancelledJobId === jobId) {
          post({
            kind: "error",
            jobId,
            code: "CANCELLED",
            message: "Transform cancelled",
          });
          return;
        }

        const slice = points.slice(i, Math.min(i + CHUNK_SIZE, points.length));
        for (const p of slice) {
          try {
            const out = proj4(fromKey, toKey, [p.x, p.y]);
            transformed.push({ id: p.id, x: out[0], y: out[1] });
            successCount++;
          } catch (e) {
            const reason = e instanceof Error ? e.message : String(e);
            failures.push({
              featureId: p.id,
              x: p.x,
              y: p.y,
              reason,
            });
            transformed.push({
              id: p.id,
              x: p.x,
              y: p.y,
              error: reason,
            });
            failureCount++;
          }
        }

        const percent = Math.round(
          ((i + slice.length) / points.length) * 100,
        );
        post({
          kind: "progress",
          jobId,
          percent,
          stage: `chunk-${i}`,
        });
      }

      post({
        kind: "complete",
        jobId,
        result: {
          jobId,
          points: transformed,
          successCount,
          failureCount,
          failures,
        },
      });
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      post({ kind: "error", jobId, code: "TRANSFORM_ERROR", message });
    }
  })();
};
