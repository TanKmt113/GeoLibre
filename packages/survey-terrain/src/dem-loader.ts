import { fromArrayBuffer, fromBlob, fromUrl } from "geotiff";

export interface DemGrid {
  id: string;
  uri: string;
  width: number;
  height: number;
  elevations: Float32Array;
  originX: number;
  originY: number;
  resX: number;
  resY: number;
  nodata: number | null;
  bounds: [number, number, number, number];
  crs?: string;
}

async function openTiff(uri: string | File) {
  if (uri instanceof File) return fromBlob(uri);
  if (uri.startsWith("http://") || uri.startsWith("https://") || uri.startsWith("blob:")) {
    return fromUrl(uri, { allowFullFile: true });
  }
  const res = await fetch(uri);
  if (!res.ok) throw new Error(`Failed to fetch DEM (${res.status})`);
  return fromArrayBuffer(await res.arrayBuffer());
}

export async function loadDemGrid(
  uri: string | File,
  id: string,
): Promise<DemGrid> {
  const tiff = await openTiff(uri);
  const image = await tiff.getImage();
  const width = image.getWidth();
  const height = image.getHeight();
  const [originX, originY] = image.getOrigin();
  const [resX, resY] = image.getResolution();
  const rasters = await image.readRasters();
  const raw = (Array.isArray(rasters) ? rasters[0] : rasters) as ArrayLike<number>;
  const elevations = Float32Array.from(raw as Iterable<number>);
  const bbox = image.getBoundingBox();
  const nodata = image.getGDALNoData();

  return {
    id,
    uri: uri instanceof File ? uri.name : uri,
    width,
    height,
    elevations,
    originX,
    originY,
    resX: Math.abs(resX),
    resY: Math.abs(resY),
    nodata: nodata != null && Number.isFinite(nodata) ? nodata : null,
    bounds: [bbox[0], bbox[1], bbox[2], bbox[3]],
    crs: String(image.getGeoKeys()?.ProjectedCSTypeGeoKey ?? "EPSG:4326"),
  };
}

/** Mapbox Terrain-RGB encoding for MapLibre raster-dem sources. */
export function encodeTerrainRgb(elevationM: number): [number, number, number] {
  const clamped = Math.max(-10000, Math.min(8856, elevationM));
  const value = Math.round((clamped + 10000) * 10);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

export function demToTerrainRgbCanvas(grid: DemGrid): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = grid.width;
  canvas.height = grid.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const image = ctx.createImageData(grid.width, grid.height);
  for (let i = 0; i < grid.elevations.length; i++) {
    const z = grid.elevations[i]!;
    if (grid.nodata != null && z === grid.nodata) continue;
    const [r, g, b] = encodeTerrainRgb(z);
    image.data[i * 4] = r;
    image.data[i * 4 + 1] = g;
    image.data[i * 4 + 2] = b;
    image.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}
