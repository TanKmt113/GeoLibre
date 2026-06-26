export type ExportFormat =
  | "geojson"
  | "csv"
  | "excel"
  | "kml"
  | "gpx"
  | "shapefile"
  | "dxf"
  | "dwg";

export interface ExportWizardState {
  layerId: string;
  format: ExportFormat;
  scope: "all" | "filtered" | "selected";
  targetCrs?: string;
  fileName: string;
  includeGeometry: boolean;
  querySql?: string;
  selectedFeatureIds?: string[];
}
