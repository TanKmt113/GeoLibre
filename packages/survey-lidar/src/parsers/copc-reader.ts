import { Copc } from "copc";
import type { PointCloudFormat } from "../types.js";

export interface CopcHierarchyNode {
  key: string;
  pointCount: number;
  byteOffset: number;
  byteLength: number;
}

export interface CopcOpenResult {
  format: PointCloudFormat;
  name: string;
  pointCount: number;
  bounds: [number, number, number, number, number, number];
  crs?: string;
  nodes: CopcHierarchyNode[];
}

function fileGetter(file: File) {
  return async (start: number, end: number) => {
    const slice = file.slice(start, end + 1);
    return new Uint8Array(await slice.arrayBuffer());
  };
}

function urlGetter(url: string) {
  return async (start: number, end: number) => {
    const res = await fetch(url, {
      headers: { Range: `bytes=${start}-${end}` },
    });
    if (!res.ok) throw new Error(`COPC range read failed (${res.status})`);
    return new Uint8Array(await res.arrayBuffer());
  };
}

/** Open COPC and read root hierarchy page. */
export async function openCopcSource(
  source: string | File,
  name?: string,
): Promise<CopcOpenResult> {
  const getter = source instanceof File ? fileGetter(source) : urlGetter(source);
  const copc = await Copc.create(getter);
  const cube = copc.info.cube;
  const bounds: [number, number, number, number, number, number] = [
    cube[0],
    cube[1],
    cube[2],
    cube[3],
    cube[4],
    cube[5],
  ];
  const subtree = await Copc.loadHierarchyPage(getter, copc.info.rootHierarchyPage);
  const nodes: CopcHierarchyNode[] = [];
  for (const [key, node] of Object.entries(subtree.nodes)) {
    if (!node) continue;
    nodes.push({
      key,
      pointCount: node.pointCount,
      byteOffset: node.pointDataOffset,
      byteLength: node.pointDataLength,
    });
  }
  return {
    format: "copc",
    name: name ?? (source instanceof File ? source.name : source),
    pointCount: copc.header.pointCount,
    bounds,
    crs: copc.wkt,
    nodes,
  };
}
