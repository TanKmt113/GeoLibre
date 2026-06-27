import type { GeoTIFF } from "geotiff";
import { fromArrayBuffer, fromBlob, fromUrl } from "geotiff";
import type { COGSource, RasterBandMeta } from "../types.js";
import {
  computeTileWindow,
  DEFAULT_TILE_SIZE,
  pickOverviewIndex,
} from "./tile-pyramid.js";
import { bandsToRgba } from "./rgba.js";

const MAX_RETRIES = 3;

async function withRetry<T>(label: string, fn: () => Promise<T>): Promise<T> {
  let last: unknown;
  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    try {
      return await fn();
    } catch (err) {
      last = err;
      const message = err instanceof Error ? err.message : String(err);
      const retriable =
        /range|network|fetch|BigTIFF|unexpected end|ECONNRESET/i.test(message);
      if (!retriable || attempt === MAX_RETRIES - 1) break;
      await new Promise((r) => setTimeout(r, 150 * (attempt + 1)));
    }
  }
  throw last instanceof Error ? last : new Error(`${label} failed`);
}

async function openGeoTiff(uri: string | File): Promise<GeoTIFF> {
  if (uri instanceof File) {
    return withRetry("COG blob open", () => fromBlob(uri));
  }
  if (uri.startsWith("blob:") || uri.startsWith("http://") || uri.startsWith("https://")) {
    return withRetry("COG URL open", () =>
      fromUrl(uri, { allowFullFile: false, cacheSize: 512 }),
    );
  }
  const res = await withRetry("COG fetch", () => fetch(uri));
  if (!res.ok) throw new Error(`Failed to fetch COG (${res.status})`);
  const buffer = await res.arrayBuffer();
  return withRetry("COG buffer open", () => fromArrayBuffer(buffer));
}

function bboxFromImage(image: {
  getBoundingBox(): number[];
}): [number, number, number, number] {
  const [minX, minY, maxX, maxY] = image.getBoundingBox();
  return [minX, minY, maxX, maxY];
}

function bandMetaFromImage(image: {
  getSamplesPerPixel(): number;
  getGDALNoData(): number | null;
  getFileDirectory(): Record<string, unknown>;
}): RasterBandMeta[] {
  const count = image.getSamplesPerPixel();
  const nodata = image.getGDALNoData();
  const meta: RasterBandMeta[] = [];
  for (let i = 0; i < count; i++) {
    meta.push({
      index: i,
      min: 0,
      max: 255,
      nodata: nodata ?? undefined,
      colorInterp: count >= 3 && i < 3 ? "rgb" : "gray",
    });
  }
  return meta;
}

export class CogReader {
  private tiff: GeoTIFF | null = null;
  private source: COGSource | null = null;

  async open(uri: string | File, sourceId: string): Promise<COGSource> {
    this.tiff = await openGeoTiff(uri);
    const image = await this.tiff.getImage();
    const width = image.getWidth();
    const height = image.getHeight();
    const overviews = await image.getOverviews();
    const overviewFactors = [1, ...overviews.map((o) => Math.round(width / o.getWidth()))];

    this.source = {
      id: sourceId,
      uri: uri instanceof File ? uri.name : uri,
      width,
      height,
      bands: bandMetaFromImage(image),
      tileSize: DEFAULT_TILE_SIZE,
      overviews: overviewFactors,
      bounds: bboxFromImage(image),
      crs: String(image.getGeoKeys()?.ProjectedCSTypeGeoKey ?? "EPSG:4326"),
    };
    return this.source;
  }

  getSource(): COGSource | null {
    return this.source;
  }

  async readTileRgba(z: number, x: number, y: number): Promise<Uint8Array> {
    if (!this.tiff || !this.source) throw new Error("COG not opened");
    const imageCount = await this.tiff.getImageCount();
    const overviewIdx = pickOverviewIndex(
      imageCount,
      this.source.width,
      this.source.height,
      z,
    );
    const image = await this.tiff.getImage(overviewIdx);
    const width = image.getWidth();
    const height = image.getHeight();
    const { window, outWidth, outHeight } = computeTileWindow(width, height, x, y);
    const rasters = await withRetry("COG tile read", () =>
      image.readRasters({
        window,
        width: outWidth,
        height: outHeight,
        interleave: true,
      }),
    );
    const flat = Array.isArray(rasters) ? (rasters[0] as ArrayLike<number>) : (rasters as ArrayLike<number>);
    const samples = image.getSamplesPerPixel();
    const bands: ArrayLike<number>[] = [];
    if (samples === 1) {
      bands.push(flat);
    } else {
      const pixels = outWidth * outHeight;
      for (let b = 0; b < samples; b++) {
        const band = new Float32Array(pixels);
        for (let i = 0; i < pixels; i++) band[i] = flat[i * samples + b]!;
        bands.push(band);
      }
    }
    const nodata = image.getGDALNoData() ?? undefined;
    return bandsToRgba(bands, outWidth, outHeight, nodata);
  }

  close(): void {
    this.tiff = null;
    this.source = null;
  }

  /** Read all bands at reduced resolution for analysis / statistics. */
  async readOverviewBands(maxDim = 512): Promise<{
    width: number;
    height: number;
    bands: Float32Array[];
    nodata?: number;
  }> {
    if (!this.tiff || !this.source) throw new Error("COG not opened");
    const image = await this.tiff.getImage();
    const srcW = image.getWidth();
    const srcH = image.getHeight();
    const scale = Math.max(srcW, srcH) / maxDim;
    const outW = Math.max(1, Math.round(srcW / Math.max(1, scale)));
    const outH = Math.max(1, Math.round(srcH / Math.max(1, scale)));
    const rasters = await withRetry("COG overview read", () =>
      image.readRasters({ width: outW, height: outH, interleave: true }),
    );
    const flat = Array.isArray(rasters)
      ? (rasters[0] as ArrayLike<number>)
      : (rasters as ArrayLike<number>);
    const samples = image.getSamplesPerPixel();
    const pixels = outW * outH;
    const bands: Float32Array[] = [];
    if (samples === 1) {
      bands.push(Float32Array.from(flat as Iterable<number>));
    } else {
      for (let b = 0; b < samples; b++) {
        const band = new Float32Array(pixels);
        for (let i = 0; i < pixels; i++) band[i] = flat[i * samples + b]!;
        bands.push(band);
      }
    }
    const nodata = image.getGDALNoData() ?? undefined;
    return { width: outW, height: outH, bands, nodata };
  }
}
