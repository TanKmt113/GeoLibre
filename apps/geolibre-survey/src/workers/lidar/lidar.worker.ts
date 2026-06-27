import type { LidarWorkerRequest, LidarWorkerResponse } from "@survey/workers";
import { parseLasBuffer } from "../../../../../packages/survey-lidar/src/parsers/las-parser.js";
import { buildOctree } from "../../../../../packages/survey-lidar/src/octree/octree-builder.js";

self.onmessage = async (ev: MessageEvent<LidarWorkerRequest>) => {
  const msg = ev.data;
  if (msg.type === "cancel") return;

  try {
    if (msg.type === "parse-chunk") {
      self.postMessage({
        type: "progress",
        jobId: msg.jobId,
        percent: 10,
      } satisfies LidarWorkerResponse);
      const batch = await parseLasBuffer(msg.buffer, msg.format);
      const points = batch.positions;
      const response: LidarWorkerResponse = {
        type: "batch",
        jobId: msg.jobId,
        points,
        count: batch.count,
        bounds: batch.bounds,
      };
      self.postMessage(response, [points.buffer]);
      return;
    }

    if (msg.type === "build-octree") {
      const grid = (msg as { positions?: Float32Array; count?: number }).positions;
      const count = (msg as { count?: number }).count ?? 0;
      if (!grid || count <= 0) throw new Error("build-octree requires positions");
      const root = buildOctree(grid, count);
      const response: LidarWorkerResponse = {
        type: "octree-ready",
        jobId: msg.jobId,
        datasetId: msg.datasetId,
        rootKey: root.key,
      };
      self.postMessage(response);
      return;
    }

    if (msg.type === "copc-open") {
      self.postMessage({
        type: "complete",
        jobId: msg.jobId,
        result: { url: msg.url, status: "deferred-to-main" },
      } satisfies LidarWorkerResponse);
      return;
    }

    throw new Error(`Unsupported lidar worker request: ${(msg as { type: string }).type}`);
  } catch (err) {
    const response: LidarWorkerResponse = {
      type: "error",
      jobId: "jobId" in msg ? msg.jobId : "unknown",
      code: "LIDAR_WORKER_FAILED",
      message: err instanceof Error ? err.message : "lidar worker failed",
    };
    self.postMessage(response);
  }
};
