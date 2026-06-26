import type {
  ColumnSchema,
  QueryPageInput,
  QueryPageResult,
  QueryResult,
  RegisterTableInput,
  TableRegistration,
} from "../types/processing.js";
import type { AttributeTableState } from "../store/attribute-store.js";

export interface DatabaseManager {
  initialize(): Promise<void>;
  shutdown(): Promise<void>;
  isReady(): boolean;
  registerTable(input: RegisterTableInput): Promise<TableRegistration>;
  unregisterTable(tableId: string): Promise<void>;
  getTable(tableId: string): TableRegistration | undefined;
}

export interface QueryService {
  query<T = Record<string, unknown>>(
    sql: string,
    params?: unknown[],
  ): Promise<QueryResult<T>>;
  queryPage(input: QueryPageInput): Promise<QueryPageResult>;
  explain(sql: string): Promise<string>;
}

export interface TableProvider {
  getPage(state: AttributeTableState): Promise<QueryPageResult>;
  getColumns(tableId: string): Promise<ColumnSchema[]>;
  exportQuery(state: AttributeTableState): string;
}

export interface CoordinateEngine {
  transform(
    point: [number, number],
    from: string,
    to: string,
  ): Promise<[number, number]>;
  batchTransform(input: {
    jobId: string;
    points: Array<{ id?: string; x: number; y: number }>;
    sourceProjectionId: string;
    targetProjectionId: string;
    resumeFrom?: number;
  }): Promise<{
    successCount: number;
    failureCount: number;
    points: Array<{ id?: string; x: number; y: number; error?: string }>;
  }>;
}

export interface GeometryEngineContract {
  run(
    op: string,
    input: GeoJSON.Geometry | GeoJSON.FeatureCollection,
    options?: Record<string, unknown>,
  ): Promise<unknown>;
}

export interface ExportEngineContract {
  exportLayer(
    jobId: string,
    layerId: string,
    format: string,
    scope: "all" | "filtered" | "selected",
    sql?: string,
  ): Promise<{ fileName: string; blob: Blob }>;
}

export type EngineBackend = "js" | "wasm";

export interface EngineRegistry {
  duckdb: DatabaseManager | null;
  coords: CoordinateEngine | null;
  geometry: GeometryEngineContract | null;
  export: ExportEngineContract | null;
  setDuckdb(engine: DatabaseManager): void;
  setCoords(engine: CoordinateEngine): void;
  setGeometry(engine: GeometryEngineContract): void;
  setExport(engine: ExportEngineContract): void;
}

class EngineRegistryImpl implements EngineRegistry {
  duckdb: DatabaseManager | null = null;
  coords: CoordinateEngine | null = null;
  geometry: GeometryEngineContract | null = null;
  export: ExportEngineContract | null = null;

  setDuckdb(engine: DatabaseManager): void {
    this.duckdb = engine;
  }
  setCoords(engine: CoordinateEngine): void {
    this.coords = engine;
  }
  setGeometry(engine: GeometryEngineContract): void {
    this.geometry = engine;
  }
  setExport(engine: ExportEngineContract): void {
    this.export = engine;
  }
}

export const engineRegistry = new EngineRegistryImpl();

/** @deprecated Use engineRegistry.duckdb */
export const engines = engineRegistry;
