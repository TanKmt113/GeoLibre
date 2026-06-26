export interface ProjectionDefinition {
  id: string;
  label: string;
  epsg?: number;
  wkt?: string;
  proj4?: string;
  centralMeridian?: number;
  falseEasting?: number;
  falseNorthing?: number;
  scaleFactor?: number;
  ellipsoid?: string;
  datum?: string;
  zoneType?: "3" | "6" | null;
  provinceCode?: string;
  provinceName?: string;
}

/** CRS detection outcome from metadata or coordinate heuristics. */
export interface CrsDetectionResult {
  projectionId: string | null;
  label: string;
  confidence: number;
  method: "prj" | "bounds" | "metadata" | "unknown";
  requiresWizard: boolean;
  candidates: Array<{
    projectionId: string;
    label?: string;
    confidence: number;
  }>;
}

/** Single-point transform failure in batch jobs. */
export interface TransformFailure {
  featureId?: string;
  x: number;
  y: number;
  reason: string;
}
