import type { JobStatus } from "@survey/core";

export type ReportType =
  | "coordinate"
  | "bearing"
  | "area"
  | "traverse"
  | "parcel"
  | "consolidated";

export type ReportFormat = "pdf" | "xlsx" | "csv";

export interface ReportOptions {
  title?: string;
  includeHeader?: boolean;
  /** Re-run traverse when no persisted COGO job is available. */
  traverseInput?: Record<string, unknown>;
}

export interface ReportRequest {
  type: ReportType;
  format: ReportFormat;
  layerIds?: string[];
  cogoJobId?: string;
  options?: ReportOptions;
}

export interface ReportArtifact {
  id: string;
  blob: Blob;
  filename: string;
  rowCount: number;
}

export interface SurveyReport {
  id: string;
  type: ReportType;
  sourceLayerIds?: string[];
  cogoJobId?: string;
  generatedAt: number;
  format: ReportFormat;
  status: JobStatus;
}

export interface ReportTemplateInfo {
  id: string;
  label: string;
  type: ReportType;
}
