import type { SpectralIndex } from "../../../../../packages/survey-raster/src/analysis/indices.js";
import {
  computeIndexRaster,
  indexToRgba,
} from "../../../../../packages/survey-raster/src/analysis/indices.js";
import { computeHistogram } from "../../../../../packages/survey-raster/src/analysis/statistics.js";
import type { RasterWorkerRequest, RasterWorkerResponse } from "@survey/workers";

function decodeTileBuffer(buffer: ArrayBuffer): ArrayBuffer {
  const view = new Uint8Array(buffer);
  if (view.length % 4 === 0) return buffer;
  const rgba = new Uint8Array(view);
  return rgba.buffer.slice(rgba.byteOffset, rgba.byteOffset + rgba.byteLength);
}

self.onmessage = (ev: MessageEvent<RasterWorkerRequest>) => {
  const msg = ev.data;
  if (msg.type === "cancel") return;

  if (msg.type === "decode-tile") {
    try {
      const rgba = decodeTileBuffer(msg.buffer);
      const response: RasterWorkerResponse = {
        type: "tile-ready",
        jobId: msg.jobId,
        tileKey: msg.tileKey,
        rgba,
      };
      self.postMessage(response, [rgba]);
    } catch (err) {
      const response: RasterWorkerResponse = {
        type: "error",
        jobId: msg.jobId,
        code: "DECODE_FAILED",
        message: err instanceof Error ? err.message : "decode failed",
      };
      self.postMessage(response);
    }
    return;
  }

  if (msg.type === "analyze") {
    void (async () => {
      try {
        const recipe = msg.recipe as {
          operation?: string;
          bandIndices?: number[];
          width?: number;
          height?: number;
          bands?: Float32Array[];
          nodata?: number;
        };
        const width = recipe.width ?? 0;
        const height = recipe.height ?? 0;
        const bands = recipe.bands ?? [];
        const pixels = width * height;
        const op = (recipe.operation ?? "ndvi") as SpectralIndex;
        const values = computeIndexRaster(
          op,
          bands,
          recipe.bandIndices ?? [0, 1],
          pixels,
          recipe.nodata,
        );
        const rgba = indexToRgba(values, width, height);
        const response: RasterWorkerResponse = {
          type: "analysis-ready",
          jobId: msg.jobId,
          outputLayerId: `worker-${msg.jobId}`,
        };
        self.postMessage({ ...response, rgba, width, height });
      } catch (err) {
        self.postMessage({
          type: "error",
          jobId: msg.jobId,
          code: "ANALYZE_FAILED",
          message: err instanceof Error ? err.message : "analyze failed",
        } satisfies RasterWorkerResponse);
      }
    })();
    return;
  }

  if (msg.type === "histogram") {
    void (async () => {
      try {
        const values = (msg as { values?: Float32Array }).values;
        if (!values) throw new Error("histogram requires values buffer");
        const hist = computeHistogram(values, msg.bins ?? 256);
        const response: RasterWorkerResponse = {
          type: "histogram-ready",
          jobId: msg.jobId,
          bins: hist.bins,
          counts: hist.counts,
        };
        self.postMessage(response);
      } catch (err) {
        self.postMessage({
          type: "error",
          jobId: msg.jobId,
          code: "HISTOGRAM_FAILED",
          message: err instanceof Error ? err.message : "histogram failed",
        } satisfies RasterWorkerResponse);
      }
    })();
    return;
  }

  const response: RasterWorkerResponse = {
    type: "error",
    jobId: "jobId" in msg ? msg.jobId : "unknown",
    code: "NOT_IMPLEMENTED",
    message: `Unsupported raster worker request: ${msg.type}`,
  };
  self.postMessage(response);
};
