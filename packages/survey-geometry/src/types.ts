/** Supported geometry operations (Turf-backed default). */
export type GeometryOp =
  | "distance"
  | "area"
  | "bearing"
  | "buffer"
  | "union"
  | "difference"
  | "centroid"
  | "envelope"
  | "convexHull"
  | "nearestPoint"
  | "intersection";

export type Units = "meters" | "kilometers" | "miles" | "degrees";

export interface MeasurementResult {
  op: GeometryOp;
  value: number;
  units: string;
  geometry?: GeoJSON.Geometry;
  label?: string;
}

export interface GeometryInputMap {
  distance: { from: GeoJSON.Position; to: GeoJSON.Position; units?: Units };
  area: { geometry: GeoJSON.Polygon | GeoJSON.MultiPolygon; units?: Units };
  bearing: { from: GeoJSON.Position; to: GeoJSON.Position };
  buffer: {
    geometry: GeoJSON.Geometry;
    distance: number;
    units?: Units;
  };
  union: { features: GeoJSON.Feature[] };
  difference: { a: GeoJSON.Feature; b: GeoJSON.Feature };
  centroid: { geometry: GeoJSON.Geometry };
  envelope: { geometry: GeoJSON.Geometry };
  convexHull: { features: GeoJSON.Feature[] };
  nearestPoint: { point: GeoJSON.Position; features: GeoJSON.Feature[] };
  intersection: { a: GeoJSON.Geometry; b: GeoJSON.Geometry };
}
