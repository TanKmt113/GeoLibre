import type { ImportWorkerRequest, ImportWorkerResponse } from "@survey/workers";

self.onmessage = (event: MessageEvent<ImportWorkerRequest>) => {
  const msg = event.data;
  if (msg.kind === "cancel") return;

  const { jobId } = msg;
  const post = (r: ImportWorkerResponse) => self.postMessage(r);

  const features = [
    {
      id: "hello-1",
      type: "Feature" as const,
      geometry: { type: "Point" as const, coordinates: [105.85, 21.03] },
      properties: { name: "Hello Import" },
      layerId: "",
    },
  ];

  if (msg.kind === "preview") {
    post({
      kind: "preview-result",
      jobId,
      payload: {
        preview: {
          validation: { valid: true, errors: [], warnings: [] },
          geometryType: "Point",
          featureCount: 1,
          bounds: [105.85, 21.03, 105.85, 21.03],
          sampleFeatures: features,
          crs: { epsg: 4326, wkt: null, assumed: true },
        },
      },
    });
    return;
  }

  post({ kind: "parse-result", jobId, features });
};
