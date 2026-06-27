import type { JobStatus } from "@survey/core";

export interface ImportWarning {
  code: string;
  entityType?: string;
  message: string;
}

export interface ImportProgress {
  percent: number;
  entityCount: number;
  stage?: string;
}

export interface DxfImportOptions {
  crs?: string;
  layerFilter?: string[];
  expandBlocks?: boolean;
  encoding?: "utf-8" | "auto";
}

export interface CadLayerMetadata {
  cadLayerName: string;
  color?: number;
  linetype?: string;
  lineweight?: number;
  transparency?: number;
  frozen: boolean;
  locked: boolean;
  plot: boolean;
  sourceDrawingId?: string;
}

export interface CadEntityMetadata {
  entityType: string;
  handle?: string;
  blockName?: string;
  scale?: [number, number, number];
  rotation?: number;
  text?: string;
  dimensionStyle?: string;
}

export interface ImportedCadLayer {
  name: string;
  color?: number;
  linetype?: string;
  lineweight?: number;
  frozen?: boolean;
  locked?: boolean;
}

export interface CadImportResult {
  layers: ImportedCadLayer[];
  features: GeoJSON.Feature[];
  warnings: ImportWarning[];
  metadata: { version: string; entityCount: number; unit: string };
}

export interface DxfProbeResult {
  version: string;
  unit: string;
  layerCount: number;
  entityCount: number;
}

export type ExportScope = "all" | "filtered" | "selected";

export interface DxfExportRequest {
  layerIds: string[];
  crs: string;
  scope?: ExportScope;
  selectedFeatureIds?: string[];
  includeBlocks?: boolean;
  metricUnits?: boolean;
}

export interface DxfExportOptions {
  version?: string;
  metricUnits?: boolean;
}

export interface DxfWriteInput {
  features: GeoJSON.Feature[];
  layers: ImportedCadLayer[];
}

export interface CadDrawingImport {
  id: string;
  sourcePath?: string;
  format: "dxf" | "dwg";
  dxfVersion?: string;
  adapterId?: string;
  status: JobStatus;
  entityCount?: number;
  layerCount?: number;
  warnings?: ImportWarning[];
  progress?: number;
  cancelled?: boolean;
}
