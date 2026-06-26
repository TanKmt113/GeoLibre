export type SnapMode =
  | "vertex"
  | "edge"
  | "midpoint"
  | "endpoint"
  | "intersection"
  | "grid"
  | "angle"
  | "distance";

export interface SnapConfiguration {
  enabled: boolean;
  toleranceM: number;
  modes: SnapMode[];
  gridSpacingM?: number;
  angleIncrement?: number;
  showGuides: boolean;
}

export interface SnapHit {
  mode: SnapMode;
  position: GeoJSON.Position;
  featureId?: string;
  vertexIndex?: number;
  distanceM: number;
}

export interface SnapGuide {
  type: "line" | "arc" | "point";
  geometry: GeoJSON.Geometry;
  label?: string;
}

export interface SnapContext {
  activeModes: SnapMode[];
  excludeFeatureIds?: string[];
  basePoint?: GeoJSON.Position;
}

export const DEFAULT_SNAP_CONFIG: SnapConfiguration = {
  enabled: true,
  toleranceM: 0.5,
  modes: [
    "vertex",
    "edge",
    "midpoint",
    "endpoint",
    "intersection",
    "grid",
    "angle",
    "distance",
  ],
  gridSpacingM: 10,
  angleIncrement: 15,
  showGuides: true,
};
