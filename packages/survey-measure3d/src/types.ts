export type Measure3DTool =
  | "distance"
  | "area"
  | "height"
  | "volume"
  | "cut"
  | "fill"
  | "profile"
  | "crossSection"
  | "bearing";

export interface Measurement3D {
  id: string;
  tool: Measure3DTool;
  positions: [number, number, number][];
  value: number;
  unit: string;
  createdAt: number;
  cutM3?: number;
  fillM3?: number;
  bearingDeg?: number;
}

export interface VolumeRequest {
  layerId: string;
  polygon: [number, number][];
  baseElevationM?: number;
}

export const MEASURE3D_PACKAGE_VERSION = "0.1.0";
