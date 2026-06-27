import type { PointCloudFormat } from "../types.js";

export interface EptManifest {
  format: PointCloudFormat;
  name: string;
  pointCount: number;
  bounds: [number, number, number, number, number, number];
  tileUrlTemplate: string;
  span: number;
  schema: string[];
  crs?: string;
}

export interface EptTileRef {
  key: string;
  url: string;
  pointCount?: number;
}

/** Fetch EPT `ept.json` manifest and derive tile URL template. */
export async function fetchEptManifest(
  baseUrl: string,
  name?: string,
): Promise<EptManifest> {
  const root = baseUrl.replace(/\/?$/, "");
  const res = await fetch(`${root}/ept.json`);
  if (!res.ok) throw new Error(`EPT manifest not found (${res.status})`);
  const json = (await res.json()) as {
    points?: number;
    bounds?: number[];
    boundsConforming?: number[];
    span?: number;
    schema?: Array<{ name: string }>;
    srs?: { wkt?: string };
  };
  const b = json.boundsConforming ?? json.bounds ?? [0, 0, 0, 0, 0, 0];
  const schema = (json.schema ?? []).map((d) => d.name);
  return {
    format: "ept",
    name: name ?? root.split("/").pop() ?? "ept",
    pointCount: json.points ?? 0,
    bounds: [b[0]!, b[1]!, b[2]!, b[3]!, b[4]!, b[5]!],
    tileUrlTemplate: `${root}/ept-data/{key}.laz`,
    span: json.span ?? 128,
    schema,
    crs: json.srs?.wkt,
  };
}

/** List root EPT tiles from hierarchy JSON when available. */
export async function fetchEptRootTiles(baseUrl: string): Promise<EptTileRef[]> {
  const root = baseUrl.replace(/\/?$/, "");
  try {
    const res = await fetch(`${root}/ept-hierarchy/0-0-0-0.json`);
    if (!res.ok) return [];
    const hierarchy = (await res.json()) as Record<string, number[]>;
    return Object.keys(hierarchy).map((key) => ({
      key,
      url: `${root}/ept-data/${key}.laz`,
      pointCount: hierarchy[key]?.[0],
    }));
  } catch {
    return [];
  }
}
