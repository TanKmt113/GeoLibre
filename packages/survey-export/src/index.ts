import type { EventBus, SurveyEventMap } from "@survey/core";
import type { WorkerManager } from "@survey/workers";
import { ExportEngine } from "./export-engine.js";
import type { ExportEngineDeps } from "./export-engine.js";

export { ExportEngine } from "./export-engine.js";
export type { ExportEngineDeps } from "./export-engine.js";
export { downloadExportBlob } from "./download.js";
export { getExportFormats, EXPORT_FORMATS } from "./formats.js";
export { runExport } from "./writers/index.js";
export { ExportNotImplementedError } from "./writers/index.js";
export * from "./types.js";

export function createExportStack(
  deps: ExportEngineDeps,
  _bus?: EventBus<SurveyEventMap>,
) {
  const engine = new ExportEngine(deps);
  return { engine };
}

export type CreateExportStack = typeof createExportStack;
export {
  Export3DEngine,
  createExport3dStack,
  EXPORT_3D_FORMATS,
  type Export3DEngineDeps,
  type Export3DFormat,
  type Export3DFormatDescriptor,
  type SceneReportOptions,
} from "./export-3d-engine.js";
export { lasExportStub, LasExportNotAvailableError } from "./writers/las-export-stub.js";
export {
  captureCanvasViewport,
  viewportDataUrlToBlob,
  viewportFileName,
} from "./writers/scene-snapshot.js";
export { writeDerivedGeoTiff } from "./writers/geotiff.js";
export {
  exportProfileCsv,
  exportProfilePdf,
} from "./writers/profile-export.js";
