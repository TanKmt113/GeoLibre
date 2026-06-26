import type { ImportWorkerRequest, ImportWorkerResponse } from "@survey/workers";
import { feature as topoFeature } from "topojson-client";
import type { Topology } from "topojson-specification";
import {
  validateFeatureCollection,
  featuresFromCollection,
  calculateBounds,
  detectGeometryType,
  countFeatures,
  normalizeToFeatureCollection,
} from "@survey/import/worker";

const cancelled = new Set<string>();

self.onmessage = (event: MessageEvent<ImportWorkerRequest>) => {
  const msg = event.data;
  if (msg.kind === "cancel") {
    cancelled.add(msg.jobId);
    return;
  }

  const { jobId, buffer, options } = msg;
  const post = (response: ImportWorkerResponse) => self.postMessage(response);

  try {
    const text = new TextDecoder("utf-8").decode(buffer);
    const topology = JSON.parse(text) as Topology;
    const objectIds = Object.keys(topology.objects ?? {});
    const objectId = options.topoObjectId ?? objectIds[0];
    if (!objectId || !topology.objects[objectId]) {
      post({ kind: "error", jobId, code: "EMPTY_FILE", message: "No topology object" });
      return;
    }

    const geo = topoFeature(topology, topology.objects[objectId]);
    const collection = normalizeToFeatureCollection(geo);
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
      code: "CORRUPT_FILE",
      message: "Invalid TopoJSON",
    });
  }
};
