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

export interface CadEngineContract {
  importDxf(
    file: ArrayBuffer,
    options?: Record<string, unknown>,
  ): Promise<unknown>;
  exportDxf(request: Record<string, unknown>): Promise<ArrayBuffer>;
  probeDxf(file: ArrayBuffer): Promise<unknown>;
}

export interface CogoEngineContract {
  run(op: string, input: Record<string, unknown>): Promise<unknown>;
  validate(op: string, input: Record<string, unknown>): Promise<unknown>;
}

export interface TopologyEngineContract {
  run(op: string, input: Record<string, unknown>): Promise<unknown>;
}

export interface SnapEngineContract {
  hitTest(
    cursor: GeoJSON.Position,
    context?: Record<string, unknown>,
  ): Promise<unknown>;
  rebuildIndex(layers: unknown[]): Promise<void>;
}

/** Phase 5 engine contracts (implementations in @survey/scene, @survey/lidar, etc.). */
export interface SceneEngineContract {
  getViewMode(): string;
  setViewMode(mode: string): Promise<void>;
}

export interface LidarEngineContract {
  probe(source: string | File): Promise<unknown>;
  open(request: Record<string, unknown>): Promise<unknown>;
  cancel(datasetId: string): void;
}

export interface RasterEngineContract {
  open(uri: string | File): Promise<unknown>;
  readTile(sourceId: string, z: number, x: number, y: number): Promise<ArrayBuffer>;
  close(sourceId: string): void;
}

export interface TerrainEngineContract {
  open(request: Record<string, unknown>): Promise<unknown>;
  sampleElevation(layerId: string, lngLat: [number, number]): Promise<number | null>;
}

export type EngineBackend = "js" | "wasm";

export interface EngineRegistry {
  duckdb: DatabaseManager | null;
  coords: CoordinateEngine | null;
  geometry: GeometryEngineContract | null;
  export: ExportEngineContract | null;
  cad: CadEngineContract | null;
  cogo: CogoEngineContract | null;
  topology: TopologyEngineContract | null;
  snap: SnapEngineContract | null;
  scene: SceneEngineContract | null;
  lidar: LidarEngineContract | null;
  raster: RasterEngineContract | null;
  terrain: TerrainEngineContract | null;
  setDuckdb(engine: DatabaseManager): void;
  setCoords(engine: CoordinateEngine): void;
  setGeometry(engine: GeometryEngineContract): void;
  setExport(engine: ExportEngineContract): void;
  setCad(engine: CadEngineContract): void;
  setCogo(engine: CogoEngineContract): void;
  setTopology(engine: TopologyEngineContract): void;
  setSnap(engine: SnapEngineContract): void;
  setScene(engine: SceneEngineContract): void;
  setLidar(engine: LidarEngineContract): void;
  setRaster(engine: RasterEngineContract): void;
  setTerrain(engine: TerrainEngineContract): void;
}

class EngineRegistryImpl implements EngineRegistry {
  duckdb: DatabaseManager | null = null;
  coords: CoordinateEngine | null = null;
  geometry: GeometryEngineContract | null = null;
  export: ExportEngineContract | null = null;
  cad: CadEngineContract | null = null;
  cogo: CogoEngineContract | null = null;
  topology: TopologyEngineContract | null = null;
  snap: SnapEngineContract | null = null;
  scene: SceneEngineContract | null = null;
  lidar: LidarEngineContract | null = null;
  raster: RasterEngineContract | null = null;
  terrain: TerrainEngineContract | null = null;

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
  setCad(engine: CadEngineContract): void {
    this.cad = engine;
  }
  setCogo(engine: CogoEngineContract): void {
    this.cogo = engine;
  }
  setTopology(engine: TopologyEngineContract): void {
    this.topology = engine;
  }
  setSnap(engine: SnapEngineContract): void {
    this.snap = engine;
  }
  setScene(engine: SceneEngineContract): void {
    this.scene = engine;
  }
  setLidar(engine: LidarEngineContract): void {
    this.lidar = engine;
  }
  setRaster(engine: RasterEngineContract): void {
    this.raster = engine;
  }
  setTerrain(engine: TerrainEngineContract): void {
    this.terrain = engine;
  }
}

export const engineRegistry = new EngineRegistryImpl();

/** @deprecated Use engineRegistry.duckdb */
export const engines = engineRegistry;
