/// <reference lib="webworker" />
import type { ProcessingResponse } from "@survey/workers";
import type { ExportFormat } from "@survey/export";
import { runExport } from "@survey/export/writers";

self.onmessage = (event: MessageEvent) => {
  const msg = event.data;
  if (msg.kind === "export-layer") {
    try {
      const rows = (msg.rows ?? []) as Record<string, unknown>[];
      const chunkSize = 5000;
      post({
        kind: "progress",
        jobId: msg.jobId,
        percent: 10,
        stage: "writing",
      });

      const result = runExport({
        format: msg.format as ExportFormat,
        fileName: msg.fileName ?? "export",
        rows,
        includeGeometry: msg.includeGeometry !== false,
      });

      post({
        kind: "progress",
        jobId: msg.jobId,
        percent: 90,
        stage: "complete",
      });

      post({
        kind: "complete",
        jobId: msg.jobId,
        result: {
          fileName: result.fileName,
          mimeType: result.mimeType,
          data: result.data,
          rowCount: rows.length,
          chunkSize,
        },
      } satisfies ProcessingResponse);
    } catch (e) {
      post({
        kind: "error",
        jobId: msg.jobId,
        code: "EXPORT_ERROR",
        message: e instanceof Error ? e.message : "Export failed",
      });
    }
  }
};

function post(msg: ProcessingResponse): void {
  self.postMessage(msg);
}
