import type { GeometryType } from "../types/index.js";

/** GeoJSON-compatible feature stored in FeatureStore. */
export interface GeoFeature {
  id: string;
  type: "Feature";
  geometry: GeoJSON.Geometry | null;
  properties: Record<string, unknown>;
  layerId: string;
}

export type { GeometryType };

export interface VectorLayerData {
  layerId: string;
  chunks: GeoFeature[][];
  revision: number;
  /** Cached id → chunk location; rebuilt when revision changes. */
  index?: Map<string, { chunk: number; offset: number }>;
}

export interface LayerSourceInfo {
  fileName: string;
  formatId: string;
  importedAt: string;
  importJobId: string;
}

export interface LayerStats {
  featureCount: number;
  bounds: [number, number, number, number];
  attributeFields: AttributeField[];
}

export interface AttributeField {
  name: string;
  type: "string" | "number" | "boolean" | "unknown";
}

export interface PointStyle {
  kind: "circle" | "icon";
  color: string;
  opacity: number;
  radius: number;
  iconUrl?: string;
}

export interface LineStyle {
  color: string;
  opacity: number;
  width: number;
}

export interface PolygonStyle {
  fillColor: string;
  fillOpacity: number;
  strokeColor: string;
  strokeWidth: number;
}

export interface LabelStyle {
  enabled: boolean;
  attributeKey: string;
  fontSize: number;
  color: string;
}

export interface StyleDefinition {
  geometryType: GeometryType | "mixed" | "unknown";
  point?: PointStyle;
  line?: LineStyle;
  polygon?: PolygonStyle;
  label?: LabelStyle;
}
