import type { TopologyValidationReport } from "@survey/topology";

/** Minimal snap context stored with parcel edits (full type in @survey/snap). */
export interface ParcelSnapHit {
  mode: string;
  position: GeoJSON.Position;
  featureId?: string;
  distanceM: number;
}

export type ParcelEditOperationType =
  | "split"
  | "merge"
  | "adjust"
  | "vertex-add"
  | "vertex-delete"
  | "vertex-move";

export interface ParcelSplitInput {
  featureId: string;
  cutLine: GeoJSON.LineString;
  snapContext?: ParcelSnapHit;
}

export interface ParcelMergeInput {
  featureIds: string[];
}

export interface ParcelAdjustInput {
  featureId: string;
  geometry: GeoJSON.Polygon;
}

export interface VertexEditInput {
  featureId: string;
  vertexIndex: number;
  position: GeoJSON.Position;
  operation: "vertex-add" | "vertex-delete" | "vertex-move";
}

export interface ParcelEditResult {
  success: boolean;
  newFeatureIds?: string[];
  removedFeatureIds?: string[];
  areaDelta?: number;
  topologyReport: TopologyValidationReport;
  error?: { code: string; message: string };
}

export interface ParcelEditOperation {
  operation: ParcelEditOperationType;
  targetFeatureIds: string[];
  cutLine?: GeoJSON.LineString;
  snapContext?: ParcelSnapHit;
  topologyReport?: TopologyValidationReport;
}
