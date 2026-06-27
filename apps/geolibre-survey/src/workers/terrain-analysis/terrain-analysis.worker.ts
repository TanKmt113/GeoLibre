import type {
  TerrainAnalysisWorkerRequest,
  TerrainAnalysisWorkerResponse,
} from "@survey/workers";
import { computeLineOfSight } from "../../../../../packages/survey-terrain/src/analysis/line-of-sight.js";
import { computeViewshed } from "../../../../../packages/survey-terrain/src/analysis/viewshed.js";
import { computeWatershed } from "../../../../../packages/survey-terrain/src/analysis/watershed.js";
import type { DemGrid } from "../../../../../packages/survey-terrain/src/dem-loader.js";

const cancelled = new Set<string>();

function gridFromMessage(
  grid: Extract<TerrainAnalysisWorkerRequest, { type: "viewshed" }>["grid"],
): DemGrid {
  return {
    id: "worker",
    uri: "worker",
    width: grid.width,
    height: grid.height,
    elevations: grid.elevations,
    originX: grid.originX,
    originY: grid.originY,
    resX: grid.resX,
    resY: grid.resY,
    nodata: grid.nodata,
    bounds: grid.bounds,
  };
}

function postProgress(jobId: string, percent: number): void {
  const response: TerrainAnalysisWorkerResponse = {
    type: "progress",
    jobId,
    percent,
  };
  self.postMessage(response);
}

self.onmessage = (ev: MessageEvent<TerrainAnalysisWorkerRequest>) => {
  const msg = ev.data;
  if (msg.type === "cancel") {
    cancelled.add(msg.jobId);
    return;
  }

  void (async () => {
    try {
      if (msg.type === "viewshed") {
        const grid = gridFromMessage(msg.grid);
        const out = computeViewshed(
          grid,
          msg.observer,
          msg.radiusM,
          (percent) => postProgress(msg.jobId, percent),
          () => cancelled.has(msg.jobId),
        );
        cancelled.delete(msg.jobId);
        const response: TerrainAnalysisWorkerResponse = {
          type: "mask-ready",
          jobId: msg.jobId,
          mask: out.visible.buffer,
          width: out.width,
          height: out.height,
        };
        self.postMessage(response, [out.visible.buffer]);
        return;
      }

      if (msg.type === "watershed") {
        const grid = gridFromMessage(msg.grid);
        const mask = computeWatershed(
          grid,
          msg.pourPoint,
          (percent) => postProgress(msg.jobId, percent),
          () => cancelled.has(msg.jobId),
        );
        cancelled.delete(msg.jobId);
        const response: TerrainAnalysisWorkerResponse = {
          type: "mask-ready",
          jobId: msg.jobId,
          mask: mask.buffer,
          width: grid.width,
          height: grid.height,
        };
        self.postMessage(response, [mask.buffer]);
        return;
      }

      if (msg.type === "line-of-sight") {
        const grid = gridFromMessage(msg.grid);
        const los = computeLineOfSight(grid, msg.from, msg.to);
        cancelled.delete(msg.jobId);
        const response: TerrainAnalysisWorkerResponse = {
          type: "los-result",
          jobId: msg.jobId,
          clear: los.clear,
          obstruction: los.obstruction,
          samples: los.samples,
        };
        self.postMessage(response);
        return;
      }

      self.postMessage({
        type: "error",
        jobId: "jobId" in msg ? msg.jobId : "unknown",
        code: "NOT_IMPLEMENTED",
        message: `Unsupported terrain-analysis request: ${(msg as { type?: string }).type}`,
      } satisfies TerrainAnalysisWorkerResponse);
    } catch (err) {
      self.postMessage({
        type: "error",
        jobId: "jobId" in msg ? msg.jobId : "unknown",
        code: "ANALYSIS_FAILED",
        message: err instanceof Error ? err.message : "analysis failed",
      } satisfies TerrainAnalysisWorkerResponse);
    }
  })();
};
