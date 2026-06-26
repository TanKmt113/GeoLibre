import type { ImportWorkerRequest, ImportWorkerResponse } from "@survey/workers";
import {
  validateFeatureCollection,
  featuresFromCollection,
  calculateBounds,
  detectGeometryType,
  countFeatures,
} from "@survey/import/worker";

const cancelled = new Set<string>();

self.onmessage = (event: MessageEvent<ImportWorkerRequest>) => {
  const msg = event.data;
  if (msg.kind === "cancel") {
    cancelled.add(msg.jobId);
    return;
  }

  const { jobId, buffer, options } = msg;
  if (cancelled.has(jobId)) return;

  const post = (response: ImportWorkerResponse) => self.postMessage(response);

  try {
    const text = new TextDecoder("utf-8").decode(buffer);
    const data = JSON.parse(text) as GeoJSON.FeatureCollection;

    const validation = validateFeatureCollection(data);
    const features = featuresFromCollection(data);
    if (cancelled.has(jobId)) {
      post({
        kind: "error",
        jobId,
        code: "CANCELLED",
        message: "Import cancelled",
      });
      return;
    }

    const bounds = calculateBounds(features);
    const geometryType = detectGeometryType(features);
    const featureCount = countFeatures(features);
    post({ kind: "progress", jobId, percent: 90, stage: "validating" });

    if (msg.kind === "preview") {
      post({
        kind: "preview-result",
        jobId,
        payload: {
          preview: {
            validation,
            geometryType,
            featureCount,
            bounds,
            sampleFeatures: features.slice(0, 50),
            crs: { epsg: 4326, wkt: null, assumed: true },
          },
        },
      });
      return;
    }

    if (cancelled.has(jobId)) {
      post({
        kind: "error",
        jobId,
        code: "CANCELLED",
        message: "Import cancelled",
      });
      return;
    }

    post({ kind: "progress", jobId, percent: 90, stage: "complete" });
    post({ kind: "parse-result", jobId, features });
  } catch {
    post({
      kind: "error",
      jobId,
      code: "CORRUPT_FILE",
      message: "Invalid GeoJSON",
    });
  }
};
