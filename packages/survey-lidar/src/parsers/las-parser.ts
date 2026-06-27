import { parse } from "@loaders.gl/core";
import { LASLoader } from "@loaders.gl/las";
import type { LASMesh } from "@loaders.gl/las";
import type { PointAttributeFlags, PointCloudFormat } from "../types.js";

export interface LasHeaderInfo {
  format: PointCloudFormat;
  pointCount: number;
  bounds: [number, number, number, number, number, number];
  attributes: PointAttributeFlags;
  scale: [number, number, number];
  offset: [number, number, number];
  crs?: string;
}

export interface ParsedPointBatch {
  positions: Float32Array;
  count: number;
  colors?: Uint8Array;
  intensities?: Uint16Array;
  classifications?: Uint8Array;
  bounds: [number, number, number, number, number, number];
  header: LasHeaderInfo;
}

function boundsFromPositions(
  positions: Float32Array,
  count: number,
): [number, number, number, number, number, number] {
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i < count; i++) {
    const x = positions[i * 3]!;
    const y = positions[i * 3 + 1]!;
    const z = positions[i * 3 + 2]!;
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (z < minZ) minZ = z;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
    if (z > maxZ) maxZ = z;
  }
  return [minX, minY, minZ, maxX, maxY, maxZ];
}

function headerFromMesh(mesh: LASMesh, format: PointCloudFormat): LasHeaderInfo {
  const header = mesh.loaderData;
  const positions = mesh.attributes.POSITION?.value as Float32Array;
  const count = header?.pointsCount ?? positions.length / 3;
  const bounds = boundsFromPositions(positions, count);
  return {
    format,
    pointCount: count,
    bounds,
    scale: header?.scale ?? [1, 1, 1],
    offset: header?.offset ?? [0, 0, 0],
    attributes: {
      hasRgb: Boolean(mesh.attributes.COLOR_0),
      hasIntensity: Boolean(mesh.attributes.intensity),
      hasClassification: Boolean(mesh.attributes.classification),
      hasGpsTime: false,
      hasReturnNumber: false,
    },
  };
}

/** Parse LAS buffer via @loaders.gl/las (laz-perf backend). */
export async function parseLasBuffer(
  buffer: ArrayBuffer,
  format: PointCloudFormat = "las",
): Promise<ParsedPointBatch> {
  const mesh = (await parse(buffer, LASLoader, {
    las: { shape: "mesh", fp64: false, skip: 1 },
  })) as LASMesh;
  const positions = mesh.attributes.POSITION?.value as Float32Array;
  const count = mesh.loaderData?.pointsCount ?? positions.length / 3;
  const colors = mesh.attributes.COLOR_0?.value as Uint8Array | undefined;
  const intensities = mesh.attributes.intensity?.value as Uint16Array | undefined;
  const classifications = mesh.attributes.classification?.value as
    | Uint8Array
    | undefined;
  const header = headerFromMesh(mesh, format);
  return {
    positions,
    count,
    colors,
    intensities,
    classifications,
    bounds: header.bounds,
    header,
  };
}

export async function probeLasSource(
  source: string | File,
): Promise<LasHeaderInfo> {
  const buffer = await readSourceBuffer(source, 64 * 1024);
  const mesh = (await parse(buffer, LASLoader, {
    las: { shape: "mesh", fp64: false, skip: 100 },
  })) as LASMesh;
  const ext =
    source instanceof File
      ? source.name.toLowerCase().endsWith(".laz")
        ? "laz"
        : "las"
      : source.toLowerCase().includes(".laz")
        ? "laz"
        : "las";
  return headerFromMesh(mesh, ext);
}

async function readSourceBuffer(
  source: string | File,
  maxBytes?: number,
): Promise<ArrayBuffer> {
  if (source instanceof File) {
    const slice = maxBytes ? source.slice(0, maxBytes) : source;
    return slice.arrayBuffer();
  }
  const res = await fetch(source);
  if (!res.ok) throw new Error(`Failed to fetch LAS (${res.status})`);
  if (maxBytes && res.body) {
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    while (total < maxBytes) {
      const { done, value } = await reader.read();
      if (done || !value) break;
      chunks.push(value);
      total += value.length;
    }
    const out = new Uint8Array(Math.min(total, maxBytes));
    let offset = 0;
    for (const c of chunks) {
      const take = Math.min(c.length, maxBytes - offset);
      out.set(c.subarray(0, take), offset);
      offset += take;
      if (offset >= maxBytes) break;
    }
    return out.buffer;
  }
  return res.arrayBuffer();
}

export async function readFullLasSource(source: string | File): Promise<ArrayBuffer> {
  if (source instanceof File) return source.arrayBuffer();
  const res = await fetch(source);
  if (!res.ok) throw new Error(`Failed to fetch LAS (${res.status})`);
  return res.arrayBuffer();
}
