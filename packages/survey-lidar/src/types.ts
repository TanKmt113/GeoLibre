export type PointCloudFormat = "las" | "laz" | "copc" | "ept";

export interface PointAttributeFlags {
  hasRgb: boolean;
  hasIntensity: boolean;
  hasClassification: boolean;
  hasGpsTime: boolean;
  hasReturnNumber: boolean;
}

export interface PointCloudNode {
  id: string;
  level: number;
  pointCount: number;
  bounds: [number, number, number, number, number, number];
  uri?: string;
}

export interface PointCloudDataset {
  id: string;
  name: string;
  format: PointCloudFormat;
  pointCount: number;
  bounds: [number, number, number, number, number, number];
  attributes: PointAttributeFlags;
  nodes: PointCloudNode[];
  crs?: string;
}

export const LIDAR_PACKAGE_VERSION = "0.1.0";
