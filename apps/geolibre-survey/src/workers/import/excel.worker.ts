import type { ImportWorkerRequest, ImportWorkerResponse } from "@survey/workers";
import * as XLSX from "xlsx";
import {
  calculateBounds,
  countFeatures,
  detectGeometryType,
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
    const wb = XLSX.read(buffer, { type: "array" });
    const sheetName = options.sheetName ?? wb.SheetNames[0] ?? "";
    const sheet = wb.Sheets[sheetName];
    if (!sheet) {
      post({ kind: "error", jobId, code: "EMPTY_FILE", message: "Sheet not found" });
      return;
    }

    const allRows = XLSX.utils.sheet_to_json<Record<string, string>>(sheet);
    const headers = allRows[0] ? Object.keys(allRows[0]) : [];
    const mapping = options.columnMapping ?? {
      x: headers.find((h) => /^(x|lon|lng)$/i.test(h)) ?? headers[0] ?? "",
      y: headers.find((h) => /^(y|lat)$/i.test(h)) ?? headers[1] ?? "",
    };

    const { features, issues } = rowsToPointFeatures(allRows, mapping);
    const validation = validateTabularRows(features, issues);
    const bounds = calculateBounds(features);

    if (msg.kind === "preview") {
      post({
        kind: "preview-result",
        jobId,
        payload: {
          preview: {
            validation,
            geometryType: detectGeometryType(features),
            featureCount: countFeatures(features),
            bounds,
            sampleFeatures: features.slice(0, 50),
            tabularPreview: {
              headers,
              rows: allRows.slice(0, 20),
            },
            crs: { epsg: 4326, wkt: null, assumed: true },
            excelSheetNames: wb.SheetNames,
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
    post({ kind: "error", jobId, code: "CORRUPT_FILE", message: "Invalid Excel" });
  }
};
