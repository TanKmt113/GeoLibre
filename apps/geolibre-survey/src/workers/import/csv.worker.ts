import type { ImportWorkerRequest, ImportWorkerResponse } from "@survey/workers";
import Papa from "papaparse";
import {
  calculateBounds,
  countFeatures,
  detectGeometryType,
  decodeCsvText,
  rowsToPointFeatures,
  validateTabularRows,
} from "@survey/import/worker";

const cancelled = new Set<string>();

self.onmessage = (event: MessageEvent<ImportWorkerRequest>) => {
  const msg = event.data;
  if (msg.kind === "cancel") {
    cancelled.add(msg.jobId);
    return;
  }

  const { jobId, buffer, options } = msg;
  const post = (r: ImportWorkerResponse) => self.postMessage(r);

  try {
    const text = decodeCsvText(buffer, options.encoding);
    const parsed = Papa.parse<Record<string, string>>(text, {
      header: true,
      delimiter: options.delimiter,
      skipEmptyLines: true,
    });

    const headers = parsed.meta.fields ?? [];
    const rows = (parsed.data ?? []).slice(0, 100);
    const mapping = options.columnMapping ?? {
      x: headers.find((h) => /^(x|lon|lng|longitude)$/i.test(h)) ?? headers[0] ?? "",
      y: headers.find((h) => /^(y|lat|latitude)$/i.test(h)) ?? headers[1] ?? "",
    };

    const allRows = parsed.data ?? [];
    const { features, issues } = rowsToPointFeatures(allRows, mapping);
    const validation = validateTabularRows(features, issues);
    const bounds = calculateBounds(features);
    const geometryType = detectGeometryType(features);

    if (msg.kind === "preview") {
      post({
        kind: "preview-result",
        jobId,
        payload: {
          preview: {
            validation,
            geometryType,
            featureCount: countFeatures(features),
            bounds,
            sampleFeatures: features.slice(0, 50),
            tabularPreview: { headers, rows: rows.slice(0, 20) },
            crs: { epsg: 4326, wkt: null, assumed: true },
          },
        },
      });
      return;
    }

    if (cancelled.has(jobId)) {
      post({ kind: "error", jobId, code: "CANCELLED", message: "Cancelled" });
      return;
    }

    post({ kind: "parse-result", jobId, features });
  } catch {
    post({ kind: "error", jobId, code: "CORRUPT_FILE", message: "Invalid CSV" });
  }
};
