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

export type TopologyUnits = "meters" | "kilometers" | "miles";

export interface TopologyInputMap {
  union: { features: GeoJSON.Feature[] };
  difference: { a: GeoJSON.Feature; b: GeoJSON.Feature };
  buffer: { feature: GeoJSON.Feature; distance: number; units?: TopologyUnits };
  intersection: { a: GeoJSON.Feature; b: GeoJSON.Feature };
  split: { polygon: GeoJSON.Feature; cutter: GeoJSON.LineString };
  merge: { features: GeoJSON.Feature[] };
  validate: { features: GeoJSON.Feature[] };
  repair: { feature: GeoJSON.Feature; strategy?: RepairStrategy };
}

export interface TopologyResult {
  op: TopologyOp;
  features: GeoJSON.Feature[];
  featureCount: number;
  validation?: TopologyValidationReport;
}
