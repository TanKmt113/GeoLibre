import type { LayerType, MapViewState } from "../types/index.js";

/** Typed domain events for publish/subscribe bus. */
export interface SurveyEventMap {
  "layer.added": { layerId: string; layerType: LayerType };
  "layer.removed": { layerId: string };
  "layer.updated": { layerId: string; patch: Record<string, unknown> };
  "map.moved": { mapView: MapViewState };
  "project.saved": { projectId: string };
  "project.opened": { projectId: string };
  "file.imported": { fileName: string; mimeType: string };
  "worker.started": { jobId: string; workerType: string };
  "worker.progress": { jobId: string; percent: number; stage?: string };
  "worker.finished": {
    jobId: string;
    result?: unknown;
    error?: string;
  };
  "import.started": { jobId: string; fileName: string; formatId: string };
  "import.progress": { jobId: string; percent: number; stage?: string };
  "import.previewReady": { jobId: string };
  "import.completed": {
    jobId: string;
    layerId: string;
    mapDisplayCapped?: boolean;
    totalFeatures?: number;
  };
  "import.failed": { jobId: string; code: string; message: string };
  "import.cancelled": { jobId: string };
  "map.fitBounds": { bounds: [number, number, number, number] };
  "feature.selected": { layerId: string; featureIds: string[] };
  "duckdb.ready": Record<string, never>;
  "duckdb.tableRegistered": {
    tableId: string;
    layerId: string;
    rowCount: number;
  };
  "duckdb.queryComplete": { jobId: string; durationMs: number };
  "duckdb.error": { message: string };
  "coords.transformProgress": {
    jobId: string;
    percent: number;
    successCount: number;
    failureCount: number;
  };
  "coords.transformStarted": { jobId: string };
  "coords.transformCompleted": {
    jobId: string;
    successCount: number;
    failureCount: number;
  };
  "geometry.completed": { jobId: string; op: string; result?: unknown };
  "geometry.started": { jobId: string; op: string };
  "geometry.failed": { jobId: string; message: string };
  "export.started": { jobId: string; format: string };
  "export.completed": { jobId: string; fileName: string };
  "export.failed": { jobId: string; message: string };
  "crs.wizardOpened": { layerId: string };
  "crs.assigned": { layerId: string; projectionId: string };
  "validation.completed": { jobId: string; findingCount: number };
}

export type SurveyEventType = keyof SurveyEventMap;
