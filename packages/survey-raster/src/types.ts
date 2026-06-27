export interface RasterBandMeta {
  index: number;
  name?: string;
  min: number;
  max: number;
  nodata?: number;
  colorInterp?: "gray" | "palette" | "rgb";
}

export interface COGSource {
  id: string;
  uri: string;
  width: number;
  height: number;
  bands: RasterBandMeta[];
  tileSize: number;
  overviews: number[];
  crs?: string;
  bounds: [number, number, number, number];
}

export interface RasterAnalysisRecipe {
  id: string;
  name: string;
  operation: "ndvi" | "ndwi" | "ndbi" | "hillshade" | "slope" | "custom";
  bandIndices: number[];
  params?: Record<string, number>;
}

export const RASTER_PACKAGE_VERSION = "0.1.0";
