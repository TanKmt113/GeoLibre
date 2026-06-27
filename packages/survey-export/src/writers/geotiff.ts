import { writeArrayBuffer } from "geotiff";

export interface GeoTiffRasterInput {
  width: number;
  height: number;
  values: Float32Array;
  originX: number;
  originY: number;
  resX: number;
  resY: number;
  nodata?: number | null;
  crsGeoKey?: number;
}

export interface GeoTiffExportOptions {
  fileName?: string;
  crsGeoKey?: number;
}

/** Write a single-band Float32 GeoTIFF from a derived raster grid. */
export function writeDerivedGeoTiff(
  raster: GeoTiffRasterInput,
  options?: GeoTiffExportOptions,
): { blob: Blob; fileName: string } {
  const metadata: Record<string, unknown> = {
    width: raster.width,
    height: raster.height,
    ModelPixelScale: [raster.resX, raster.resY, 0],
    ModelTiepoint: [0, 0, 0, raster.originX, raster.originY, 0],
  };
  if (raster.nodata != null) metadata.GDAL_NODATA = String(raster.nodata);
  const geoKey = options?.crsGeoKey ?? raster.crsGeoKey;
  if (geoKey != null) metadata.ProjectedCSTypeGeoKey = geoKey;

  const bytes = writeArrayBuffer(
    raster.values,
    metadata as Parameters<typeof writeArrayBuffer>[1],
  );
  const fileName = options?.fileName ?? "derived.tif";
  return {
    blob: new Blob([bytes], { type: "image/tiff" }),
    fileName: fileName.endsWith(".tif") ? fileName : `${fileName}.tif`,
  };
}
