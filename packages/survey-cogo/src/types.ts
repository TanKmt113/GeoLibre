import type { JobStatus } from "@survey/core";

export type CogoOp =
  | "bearing"
  | "azimuth"
  | "forward"
  | "inverse"
  | "coordinate-from-distance"
  | "coordinate-from-bearing"
  | "deflection"
  | "traverse"
  | "resection"
  | "intersection-line-line"
  | "intersection-line-arc"
  | "circular-curve"
  | "spiral-curve"
  | "offset"
  | "station"
  | "chainage";

export interface SurveyPoint {
  id?: string;
  easting: number;
  northing: number;
  elevation?: number;
}

export interface TraverseLeg {
  fromId?: string;
  toId?: string;
  bearing: number;
  distance: number;
}

export interface TraverseLegInput {
  bearing: number;
  distance: number;
}

export interface CogoError {
  code: string;
  message: string;
  field?: string;
}

export interface CogoValidation {
  valid: boolean;
  errors: CogoError[];
}

export interface CogoResult {
  op: CogoOp;
  points?: SurveyPoint[];
  metrics?: Record<string, number>;
  legs?: TraverseLeg[];
}

export interface CogoJob {
  id: string;
  operation: CogoOp;
  input: Record<string, unknown>;
  status: JobStatus;
  result?: CogoResult;
  error?: CogoError;
  createdAt: number;
  appliedFeatureIds?: string[];
}
