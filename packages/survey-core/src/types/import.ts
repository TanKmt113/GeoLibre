import type { GeoFeature, GeometryType } from "./features.js";
import type { JobStatus } from "./index.js";

export type ImportErrorCode =
  | "EMPTY_FILE"
  | "CORRUPT_FILE"
  | "INVALID_JSON"
  | "INVALID_XML"
  | "INVALID_GEOMETRY"
  | "INVALID_CRS"
  | "ENCODING_ERROR"
  | "MISSING_COORDINATES"
  | "UNSUPPORTED_FORMAT"
  | "FILE_TOO_LARGE"
  | "CANCELLED"
  | "UNKNOWN";

export type BBox = [number, number, number, number];

export interface CrsInfo {
  epsg: number | null;
  wkt: string | null;
  assumed: boolean;
}

export interface ImportIssue {
  code: ImportErrorCode;
  message: string;
  row?: number;
  featureId?: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: ImportIssue[];
  warnings: ImportIssue[];
}

export interface ColumnMapping {
  x: string;
  y: string;
  z?: string;
}

export interface ImportUserOptions {
  encoding: "utf-8" | "ansi";
  delimiter: "," | ";" | "\t" | "|";
  sheetName?: string;
  columnMapping?: ColumnMapping;
  topoObjectId?: string;
  fitBoundsOnImport: boolean;
}

export const DEFAULT_IMPORT_OPTIONS: ImportUserOptions = {
  encoding: "utf-8",
  delimiter: ",",
  fitBoundsOnImport: true,
};

export interface TabularPreview {
  headers: string[];
  rows: Record<string, string>[];
}

export interface ImportPreview {
  jobId: string;
  fileName: string;
  fileSize: number;
  formatId: string;
  geometryType?: GeometryType | "mixed" | "unknown";
  featureCount?: number;
  crs?: CrsInfo;
  bounds?: BBox;
  validation: ValidationResult;
  sampleFeatures?: GeoFeature[];
  tabularPreview?: TabularPreview;
  excelSheetNames?: string[];
  userOptions: ImportUserOptions;
  /** Populated by CrsDetector during preview (Phase 3). */
  crsDetection?: {
    projectionId: string | null;
    label: string;
    confidence: number;
    requiresWizard: boolean;
    method: string;
    candidates: Array<{
      projectionId: string;
      label?: string;
      confidence: number;
    }>;
  };
}

export interface ImportJobRecord {
  id: string;
  type: "import";
  status: JobStatus;
  progress: number;
  stage?: string;
  fileName: string;
  fileSize: number;
  formatId: string;
  layerId?: string;
  error?: ImportIssue;
  createdAt: number;
  completedAt?: number;
}

export interface ImporterRegistration {
  id: string;
  label: string;
  extensions: string[];
  mimeTypes?: string[];
  workerUrl?: string;
  supported: boolean;
  priority?: number;
}

export interface ParseMeta {
  geometryType: GeometryType | "mixed" | "unknown";
  featureCount: number;
  bounds?: BBox;
  crs?: CrsInfo;
}
