const DEFAULT_CRS = "vn2000-ha-noi-3";

export function formatVn2000Pair(
  lng: number,
  lat: number,
  transform: (c: [number, number], from: string, to: string) => [number, number],
  crs = DEFAULT_CRS,
): string {
  const [e, n] = transform([lng, lat], "wgs84", crs);
  return `E ${e.toFixed(3)} · N ${n.toFixed(3)}`;
}

export function gridDistanceMeters(
  a: [number, number],
  b: [number, number],
  transform: (c: [number, number], from: string, to: string) => [number, number],
  crs = DEFAULT_CRS,
): number {
  const [e1, n1] = transform(a, "wgs84", crs);
  const [e2, n2] = transform(b, "wgs84", crs);
  return Math.hypot(e2 - e1, n2 - n1);
}

export function projectDefaultCrs(
  layers: Array<{ metadata?: Record<string, unknown> }>,
): string {
  for (const layer of layers) {
    const native = layer.metadata?.nativeCrs;
    if (typeof native === "string" && native.length > 0) return native;
  }
  return DEFAULT_CRS;
}
