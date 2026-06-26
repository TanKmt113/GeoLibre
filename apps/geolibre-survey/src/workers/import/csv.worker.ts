import type { ImportWorkerRequest, ImportWorkerResponse } from "@survey/workers";
import Papa from "papaparse";
import {
  calculateBounds,
  countFeatures,
  detectGeometryType,
  decodeCsvText,
  guessColumnMapping,
  countValidCoordinateRows,
  rowsToPointFeatures,
  validateTabularRows,
} from "@survey/import/worker";

const cancelled = new Set<string>();
/** Preview only builds features for this many rows (full parse on confirm). */
const PREVIEW_FEATURE_CAP = 5_000;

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
    const previewRows = (parsed.data ?? []).slice(0, 100);
    const mapping = options.columnMapping ?? guessColumnMapping(headers);

    const allRows = parsed.data ?? [];
    const isPreview = msg.kind === "preview";
    const rowsForFeatures = isPreview
      ? allRows.slice(0, PREVIEW_FEATURE_CAP)
      : allRows;

    const { features, issues } = rowsToPointFeatures(rowsForFeatures, mapping);
    const validation = validateTabularRows(features, issues);
    const bounds = calculateBounds(features);
    const geometryType = detectGeometryType(features);

    if (isPreview) {
      const featureCount =
        allRows.length > PREVIEW_FEATURE_CAP
          ? countValidCoordinateRows(allRows, mapping)
          : countFeatures(features);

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
            tabularPreview: { headers, rows: previewRows.slice(0, 20) },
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
