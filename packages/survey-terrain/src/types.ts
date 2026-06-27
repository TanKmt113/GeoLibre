export type TerrainDerivativeKind = "hillshade" | "slope" | "aspect" | "contour";

export type TerrainDerivativeMode = TerrainDerivativeKind | "none";

export interface TerrainModel {
  id: string;
  name: string;
  demUri: string;
  resolutionM: number;
  bounds: [number, number, number, number];
  verticalExaggeration: number;
  crs?: string;
}

export interface TerrainDerivative {
  id: string;
  kind: TerrainDerivativeKind;
  layerId: string;
  params?: Record<string, number>;
}

export interface ProfileSample {
  distanceM: number;
  elevationM: number;
  lngLat: [number, number];
}

export const TERRAIN_PACKAGE_VERSION = "0.1.0";
