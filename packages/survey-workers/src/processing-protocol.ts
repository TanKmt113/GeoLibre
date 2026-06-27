import type { WorkerType } from "@survey/core";

export type ProcessingResponse =
  | { kind: "progress"; jobId: string; percent: number; stage?: string }
  | { kind: "complete"; jobId: string; result: unknown }
  | { kind: "error"; jobId: string; code: string; message: string };

export type DuckDBRequest =
  | { kind: "duckdb-init"; jobId: string }
  | {
      kind: "duckdb-register";
      jobId: string;
      tableId: string;
      sourceFormat: string;
      rows: Record<string, unknown>[];
    }
  | {
      kind: "duckdb-insert";
      jobId: string;
      tableId: string;
      rows: Record<string, unknown>[];
    }
  | {
      kind: "duckdb-query";
      jobId: string;
      sql: string;
      params?: unknown[];
    }
  | { kind: "duckdb-unregister"; jobId: string; tableId: string }
  | { kind: "cancel"; jobId: string };

export type TransformRequest = {
  kind: "transform-batch";
  jobId: string;
  sourceProjectionId: string;
  targetProjectionId: string;
  points: Array<{ id?: string; x: number; y: number }>;
  resumeFrom?: number;
  defs: Record<string, string>;
};

export type GeometryRequest = {
  kind: "geometry-run";
  jobId: string;
  op: string;
  input: unknown;
  options?: Record<string, unknown>;
};

export type ExportRequest = {
  kind: "export-layer";
  jobId: string;
  layerId: string;
  format: string;
  scope: string;
  fileName: string;
  includeGeometry?: boolean;
  rows?: Record<string, unknown>[];
};

export type ValidateRequest = {
  kind: "validate-layer";
  jobId: string;
  layerId: string;
  features: unknown[];
  crsAssigned?: boolean;
};

export type CadImportRequest = {
  kind: "cad-import-dxf";
  jobId: string;
  buffer: ArrayBuffer;
  options?: Record<string, unknown>;
};

export type CadImportDwgRequest = {
  kind: "cad-import-dwg";
  jobId: string;
  buffer: ArrayBuffer;
  options?: Record<string, unknown>;
};

export type CadProbeRequest = {
  kind: "cad-probe-dxf";
  jobId: string;
  buffer: ArrayBuffer;
};

export type CadExportRequest = {
  kind: "cad-export-dxf";
  jobId: string;
  features: GeoJSON.Feature[];
  layers: Array<{ name: string; color?: number; linetype?: string }>;
  options?: { metricUnits?: boolean };
};

export type CogoRunRequest = {
  kind: "cogo-run";
  jobId: string;
  op: string;
  input: Record<string, unknown>;
};

export type ProcessingRequest =
  | { kind: "cancel"; jobId: string }
  | DuckDBRequest
  | TransformRequest
  | GeometryRequest
  | ExportRequest
  | ValidateRequest
  | CadImportRequest
  | CadImportDwgRequest
  | CadProbeRequest
  | CadExportRequest
  | CogoRunRequest;

export interface WorkerPoolConfig {
  maxConcurrent: number;
  priorities: Record<WorkerType, number>;
}

export const DEFAULT_POOL_CONFIG: WorkerPoolConfig = {
  maxConcurrent: 2,
  priorities: {
    import: 1,
    duckdb: 2,
    transform: 3,
    geometry: 4,
    export: 5,
    validate: 6,
    coordinate: 7,
    cad: 8,
    cogo: 9,
    topology: 10,
    lidar: 11,
    raster: 12,
  },
};
