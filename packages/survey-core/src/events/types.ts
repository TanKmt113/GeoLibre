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
}

export type SurveyEventType = keyof SurveyEventMap;
