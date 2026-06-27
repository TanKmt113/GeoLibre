import type { LayerType, MapViewState } from "../types/index.js";

/** Typed domain events for publish/subscribe bus. */
export interface SurveyEventMap {
  "layer.added": { layerId: string; layerType: LayerType };
  "layer.removed": { layerId: string };
  "layer.updated": { layerId: string; patch: Record<string, unknown> };
  "map.moved": { mapView: MapViewState };
  "project.saved": { projectId: string };
  "project.opened": { projectId: string };
  "project.featuresRestored": { projectId: string; layerCount: number };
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
  "cad.import.started": { jobId: string; filename: string };
  "cad.import.progress": { jobId: string; percent: number; entityCount?: number };
  "cad.import.completed": {
    jobId: string;
    layerCount: number;
    entityCount: number;
  };
  "cad.export.completed": { jobId: string; byteLength: number };
  "cogo.completed": { jobId: string; op: string; metrics?: Record<string, number> };
  "cogo.failed": { jobId: string; code: string; message: string };
  "topology.started": { jobId: string; op: string };
  "topology.progress": { jobId: string; percent: number };
  "topology.completed": { jobId: string; outputCount: number };
  "topology.failed": { jobId: string; message: string };
  "snap.acquired": { mode: string; position: GeoJSON.Position };
  "parcel.edit.completed": { operation: string; featureIds: string[] };
  "edit.tool-changed": { tool: string | null };
  "edit.completed": { tool: string; featureIds: string[] };
  "edit.blocked": { reason: string; layerId?: string };
  "print.export.started": { layoutId: string };
  "print.export.completed": { layoutId: string; pageCount: number };
  "report.generation.started": { reportId: string; type: string };
  "report.generation.completed": { reportId: string; format: string };
  "labels.rules-changed": { layerId: string; count: number };
  "scene.modeChanged": { mode: string; previousMode: string };
  "scene.cameraChanged": { center: [number, number]; zoom: number; bearing: number; pitch: number };
  "scene.bookmarkSaved": { bookmarkId: string; name: string };
  "lidar.load.progress": { jobId: string; percent: number };
  "lidar.load.completed": { datasetId: string; layerId: string; pointCount?: number };
  "lidar.node.ready": { datasetId: string; nodeKey: string };
  "terrain.profile.completed": { layerId: string; sampleCount: number };
  "terrain.open.progress": { layerId: string; percent: number };
  "terrain.derivative.updated": { layerId: string; derivative: string };
  "terrain.analysis.progress": { jobId: string; percent: number };
  "terrain.analysis.completed": { jobId: string; resultLayerId?: string };
  "raster.open.progress": { sourceId: string; percent: number };
  "raster.tile.loaded": { sourceId: string; tileKey: string };
  "raster.analysis.completed": { recipeId: string; outputLayerId?: string };
  "raster.display.updated": { layerId: string };
  "photogrammetry.imported": { layerId: string; missionId: string; photoCount: number };
  "photogrammetry.visibility": { layerId: string };
  "measure3d.completed": { id: string; type: string };
  "export3d.completed": { jobId: string; format: string };
}

export type SurveyEventType = keyof SurveyEventMap;
