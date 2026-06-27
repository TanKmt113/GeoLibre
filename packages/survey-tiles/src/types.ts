export interface TileKey {
  z: number;
  x: number;
  y: number;
  layerId: string;
}

export interface TileRequest {
  key: TileKey;
  priority: number;
  abortSignal?: AbortSignal;
}

export const TILES_PACKAGE_VERSION = "0.1.0";
