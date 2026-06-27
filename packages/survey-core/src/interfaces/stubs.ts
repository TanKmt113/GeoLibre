/**
 * Phase 4 placeholder stubs — superseded by Phase 5 engine contracts.
 * @deprecated Use `engineRegistry.scene`, `engineRegistry.lidar`, `engineRegistry.raster`,
 *   `engineRegistry.terrain` from `@survey/core` instead.
 */
export type {
  SceneEngineContract as SceneEngine,
  LidarEngineContract as LidarEngine,
  RasterEngineContract as RasterEngine,
  TerrainEngineContract as TerrainEngine,
} from "./engines.js";

/** @deprecated Use engineRegistry.lidar */
export interface StubPingResult {
  status: "stub";
  message: string;
  plannedPhase: 5;
}

/** @deprecated Use @survey/lidar */
export interface PointCloudLayerStub {
  readonly status: "stub";
  readonly supportedFormats: ("las" | "laz" | "ept" | "copc")[];
  ping(): Promise<StubPingResult>;
}

/** @deprecated Use @survey/raster */
export interface RasterServiceStub {
  readonly status: "stub";
  readonly supportedFormats: ("cog" | "geotiff")[];
  ping(): Promise<StubPingResult>;
}

/** @deprecated Use @survey/terrain */
export interface TerrainMeshStub {
  readonly status: "stub";
  ping(): Promise<StubPingResult>;
}

/** @deprecated Planned IFC support */
export interface BimStub {
  readonly status: "stub";
  readonly supportedFormats: ("ifc")[];
  ping(): Promise<StubPingResult>;
}

const PHASE5_MSG =
  "Phase 5 engines registered — use engineRegistry or import @survey/* packages.";

/** @deprecated */
export const pointCloudLayerStub: PointCloudLayerStub = {
  status: "stub",
  supportedFormats: ["las", "laz", "ept", "copc"],
  ping: async () => ({
    status: "stub",
    message: PHASE5_MSG,
    plannedPhase: 5,
  }),
};

/** @deprecated */
export const rasterServiceStub: RasterServiceStub = {
  status: "stub",
  supportedFormats: ["cog", "geotiff"],
  ping: async () => ({
    status: "stub",
    message: PHASE5_MSG,
    plannedPhase: 5,
  }),
};

/** @deprecated */
export const terrainMeshStub: TerrainMeshStub = {
  status: "stub",
  ping: async () => ({
    status: "stub",
    message: PHASE5_MSG,
    plannedPhase: 5,
  }),
};

/** @deprecated */
export const bimStub: BimStub = {
  status: "stub",
  supportedFormats: ["ifc"],
  ping: async () => ({
    status: "stub",
    message: PHASE5_MSG,
    plannedPhase: 5,
  }),
};
