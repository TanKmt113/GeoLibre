/// <reference lib="webworker" />
import type { ProcessingResponse } from "@survey/workers";
import { LibreDwg } from "@mlightcad/libredwg-web";
import createModule from "@geolibre/libredwg-glue";
import { convertDwgWithLibreDwg } from "@survey/cad/dwg/libredwg-pipeline";
import {
  extractImportedCadLayers,
  getDxfUnits,
  getDxfVersion,
  mapDxfToFeatures,
  parseDxfBuffer,
  writeDxf,
} from "@survey/cad/dxf-pipeline";

/** Vite emits a hashed asset URL; avoid package subpath exports (not in package.json). */
const libredwgWasmUrl = new URL(
  "../../../../../node_modules/@mlightcad/libredwg-web/wasm/libredwg-web.wasm",
  import.meta.url,
).href;

const BATCH_SIZE = 2000;

let libredwgPromise: Promise<LibreDwg> | null = null;

async function getLibreDwg(): Promise<LibreDwg> {
  libredwgPromise ??= (async () => {
    const wasmInstance = await createModule({
      locateFile: () => libredwgWasmUrl,
    });
    return LibreDwg.createByWasmInstance(wasmInstance);
  })();
  return libredwgPromise;
}

function post(msg: ProcessingResponse): void {
  self.postMessage(msg);
}

self.onmessage = (event: MessageEvent) => {
  const msg = event.data;
  if (msg.kind === "cad-import-dxf") {
    void runImport(msg.jobId, msg.buffer, msg.options);
    return;
  }
  if (msg.kind === "cad-import-dwg") {
    void runDwgImport(msg.jobId, msg.buffer, msg.options);
    return;
  }
  if (msg.kind === "cad-export-dxf") {
    void runExport(msg.jobId, msg.features, msg.layers, msg.options);
    return;
  }
  if (msg.kind === "cad-probe-dxf") {
    void runProbe(msg.jobId, msg.buffer);
  }
};

async function runDwgImport(
  jobId: string,
  buffer: ArrayBuffer,
  options?: Record<string, unknown>,
): Promise<void> {
  try {
    post({ kind: "progress", jobId, percent: 5, stage: "reading DWG" });
    const encoding = (options?.encoding as "utf-8" | "auto") ?? "auto";
    const libredwg = await getLibreDwg();
    const result = convertDwgWithLibreDwg(libredwg, buffer, {
      expandBlocks: options?.expandBlocks !== false,
      encoding,
    });

    post({
      kind: "progress",
      jobId,
      percent: 90,
      stage: `mapped ${result.features.length} entities`,
    });
    post({ kind: "complete", jobId, result });
  } catch (e) {
    post({
      kind: "error",
      jobId,
      code: "CAD_DWG_IMPORT_FAILED",
      message: e instanceof Error ? e.message : String(e),
    });
  }
}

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

async function runExport(
  jobId: string,
  features: GeoJSON.Feature[],
  layers: Array<{ name: string; color?: number; linetype?: string }>,
  options?: Record<string, unknown>,
): Promise<void> {
  try {
    post({ kind: "progress", jobId, percent: 10, stage: "writing DXF" });
    const buffer = writeDxf(
      { features, layers },
      { metricUnits: options?.metricUnits !== false },
    );
    post({ kind: "progress", jobId, percent: 95, stage: "finalizing" });
    post({ kind: "complete", jobId, result: buffer });
  } catch (e) {
    post({
      kind: "error",
      jobId,
      code: "CAD_EXPORT_FAILED",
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
