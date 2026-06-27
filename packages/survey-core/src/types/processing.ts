import type { JobStatus } from "./index.js";

/** DuckDB column metadata for safe SQL builders. */
export interface ColumnSchema {
  name: string;
  sqlType: string;
  nullable: boolean;
}

/** Maps a layer to a DuckDB table. */
export interface TableRegistration {
  tableId: string;
  layerId: string;
  sourceFormat: string;
  rowCount: number;
  columns: ColumnSchema[];
  registeredAt: number;
}

export interface RegisterTableInput {
  tableId: string;
  layerId: string;
  sourceFormat: string;
  rows: Record<string, unknown>[];
}

/** SQL query job tracked in processing store. */
export interface QueryJob {
  id: string;
  tableId: string;
  sql: string;
  params?: unknown[];
  status: JobStatus;
  rowCount?: number;
  durationMs?: number;
  error?: string;
}

/** Persisted CRS assignment per layer (schema 1.2.0). */
export interface CrsAssignment {
  projectionId: string;
  source: "auto" | "user" | "prj";
  confidence?: number;
  assignedAt: number;
}

/** Batch coordinate transformation job. */
export interface TransformationJob {
  id: string;
  layerId: string;
  sourceProjectionId: string;
  targetProjectionId: string;
  status: JobStatus;
  progress: number;
  successCount: number;
  failureCount: number;
  resumeFrom?: number;
  error?: string;
}

export interface ValidationFinding {
  code: string;
  message: string;
  featureId?: string;
  severity: "error" | "warning" | "info";
}

/** Data quality validation report. */
export interface ValidationReport {
  id: string;
  layerId: string;
  status: JobStatus;
  findings: ValidationFinding[];
  scannedCount: number;
  durationMs?: number;
}

export interface ReportJob {
  id: string;
  type: string;
  format: string;
  status: JobStatus;
  progress: number;
  rowCount?: number;
  error?: string;
}

/** Export job state. */
export interface ExportJob {
  id: string;
  layerId: string;
  format: string;
  scope: "all" | "filtered" | "selected";
  status: JobStatus;
  progress: number;
  fileName?: string;
  error?: string;
}

export interface QueryPageInput {
  tableId: string;
  where?: string;
  orderBy?: string;
  limit: number;
  offset: number;
  columns?: string[];
}

export interface QueryPageResult {
  rows: Record<string, unknown>[];
  totalCount: number;
  durationMs: number;
}

export interface QueryResult<T = Record<string, unknown>> {
  rows: T[];
  durationMs: number;
}
