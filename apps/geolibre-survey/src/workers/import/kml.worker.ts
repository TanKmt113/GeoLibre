import type { ImportWorkerRequest, ImportWorkerResponse } from "@survey/workers";
import { kml } from "@tmcw/togeojson";
import {
  validateFeatureCollection,
  featuresFromCollection,
  calculateBounds,
  detectGeometryType,
  countFeatures,
  normalizeToFeatureCollection,
} from "@survey/import/worker";

const cancelled = new Set<string>();

function parseXml(buffer: ArrayBuffer): Document {
  const text = new TextDecoder("utf-8").decode(buffer);
  const doc = new DOMParser().parseFromString(text, "text/xml");
  if (doc.querySelector("parsererror")) {
    throw new Error("Invalid XML");
  }
  return doc;
}

self.onmessage = (event: MessageEvent<ImportWorkerRequest>) => {
  const msg = event.data;
  if (msg.kind === "cancel") {
    cancelled.add(msg.jobId);
    return;
  }

  const { jobId, buffer } = msg;
  const post = (response: ImportWorkerResponse) => self.postMessage(response);

  try {
    const doc = parseXml(buffer);
    const collection = normalizeToFeatureCollection(kml(doc));
    const validation = validateFeatureCollection(collection);
    const features = featuresFromCollection(collection);

    if (cancelled.has(jobId)) {
      post({ kind: "error", jobId, code: "CANCELLED", message: "Import cancelled" });
      return;
    }

    const bounds = calculateBounds(features);
    const geometryType = detectGeometryType(features);
    const featureCount = countFeatures(features);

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

    post({ kind: "parse-result", jobId, features });
  } catch {
    post({
      kind: "error",
      jobId,
      code: "INVALID_XML",
      message: "Invalid KML",
    });
  }
};
