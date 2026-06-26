import type { JobStatus } from "@survey/core";

export type TopologyOp =
  | "union"
  | "difference"
  | "buffer"
  | "intersection"
  | "split"
  | "merge"
  | "validate"
  | "repair";

export type TopologyIssueCode =
  | "self-intersection"
  | "overlap"
  | "gap"
  | "ring-orientation"
  | "duplicate-vertex";

export interface TopologyIssue {
  featureId: string;
  code: TopologyIssueCode;
  geometry?: GeoJSON.Geometry;
  message: string;
}

export interface TopologyValidationReport {
  valid: boolean;
  issues: TopologyIssue[];
}

export interface TopologyOperationJob {
  id: string;
  operation: TopologyOp;
  inputFeatureIds: string[];
  parameters?: Record<string, unknown>;
  status: JobStatus;
  outputFeatureIds?: string[];
  validation?: TopologyValidationReport;
}

export type RepairStrategy = "buffer-zero" | "make-valid";
