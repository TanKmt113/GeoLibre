/// <reference lib="webworker" />
import type { ProcessingResponse } from "@survey/workers";
import {
  extractImportedCadLayers,
  getDxfUnits,
  getDxfVersion,
  mapDxfToFeatures,
  parseDxfBuffer,
} from "@survey/cad/dxf-pipeline";

const BATCH_SIZE = 2000;

function post(msg: ProcessingResponse): void {
  self.postMessage(msg);
}

self.onmessage = (event: MessageEvent) => {
  const msg = event.data;
  if (msg.kind === "cad-import-dxf") {
    void runImport(msg.jobId, msg.buffer, msg.options);
    return;
  }
  if (msg.kind === "cad-probe-dxf") {
    void runProbe(msg.jobId, msg.buffer);
  }
};

async function runImport(
  jobId: string,
  buffer: ArrayBuffer,
  options?: Record<string, unknown>,
): Promise<void> {
  try {
    post({ kind: "progress", jobId, percent: 5, stage: "parsing" });
    const encoding = (options?.encoding as "utf-8" | "auto") ?? "auto";
    const dxf = parseDxfBuffer(buffer, encoding);
    const layers = extractImportedCadLayers(dxf);
    const entityTotal = dxf.entities?.length ?? 0;

    post({
      kind: "progress",
      jobId,
      percent: 30,
      stage: `mapping ${entityTotal} entities`,
    });

    const { features, warnings } = mapDxfToFeatures(dxf, {
      expandBlocks: options?.expandBlocks !== false,
    });

    for (let i = 0; i < features.length; i += BATCH_SIZE) {
      const done = Math.min(i + BATCH_SIZE, features.length);
      const percent = 30 + Math.round((done / Math.max(features.length, 1)) * 65);
      post({
        kind: "progress",
        jobId,
        percent,
        stage: `mapped ${done}/${features.length}`,
      });
    }

    const result = {
      layers,
      features,
      warnings,
      metadata: {
        version: getDxfVersion(dxf),
        entityCount: features.length,
        unit: getDxfUnits(dxf),
      },
    };

    post({ kind: "complete", jobId, result });
  } catch (e) {
    post({
      kind: "error",
      jobId,
      code: "CAD_IMPORT_FAILED",
      message: e instanceof Error ? e.message : String(e),
    });
  }
}

async function runProbe(jobId: string, buffer: ArrayBuffer): Promise<void> {
  try {
    const dxf = parseDxfBuffer(buffer, "auto");
    post({
      kind: "complete",
      jobId,
      result: {
        version: getDxfVersion(dxf),
        unit: getDxfUnits(dxf),
        layerCount: Object.keys(dxf.tables?.layer?.layers ?? {}).length,
        entityCount: dxf.entities?.length ?? 0,
      },
    });
  } catch (e) {
    post({
      kind: "error",
      jobId,
      code: "CAD_PROBE_FAILED",
      message: e instanceof Error ? e.message : String(e),
    });
  }
}
