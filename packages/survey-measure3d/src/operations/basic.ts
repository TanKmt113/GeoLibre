const DEG = Math.PI / 180;
const R = 6371000;

function haversineM(a: [number, number], b: [number, number]): number {
  const dLat = ((b[1] - a[1]) * Math.PI) / 180;
  const dLng = ((b[0] - a[0]) * Math.PI) / 180;
  const lat1 = (a[1] * Math.PI) / 180;
  const lat2 = (b[1] * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Euclidean 3D distance (horizontal haversine + vertical delta). */
export function distance3d(
  a: [number, number, number],
  b: [number, number, number],
): number {
  const horizontal = haversineM([a[0], a[1]], [b[0], b[1]]);
  const dz = b[2] - a[2];
  return Math.sqrt(horizontal * horizontal + dz * dz);
}

export function pathDistance3d(points: [number, number, number][]): number {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += distance3d(points[i - 1]!, points[i]!);
  }
  return total;
}

/** Horizontal bearing in degrees (0–360, north = 0). */
export function bearing3d(
  a: [number, number, number],
  b: [number, number, number],
): number {
  const dLng = ((b[0] - a[0]) * DEG);
  const lat1 = a[1] * DEG;
  const lat2 = b[1] * DEG;
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  const brg = (Math.atan2(y, x) / DEG + 360) % 360;
  return brg;
}

/** 3D polygon area via cross-product sum (Newell's method). */
export function area3d(ring: [number, number, number][]): number {
  if (ring.length < 3) return 0;
  const pts = ring[0]![0] === ring[ring.length - 1]![0] &&
    ring[0]![1] === ring[ring.length - 1]![1] &&
    ring[0]![2] === ring[ring.length - 1]![2]
    ? ring.slice(0, -1)
    : ring;
  if (pts.length < 3) return 0;

  const origin = pts[0]!;
  const toLocal = (p: [number, number, number]): [number, number, number] => {
    const x = haversineM([origin[0], origin[1]], [p[0], origin[1]]) *
      (p[0] >= origin[0] ? 1 : -1);
    const y = haversineM([origin[0], origin[1]], [origin[0], p[1]]) *
      (p[1] >= origin[1] ? 1 : -1);
    return [x, y, p[2] - origin[2]];
  };

  const local = pts.map(toLocal);
  let cx = 0;
  let cy = 0;
  let cz = 0;
  for (let i = 0; i < local.length; i++) {
    const p0 = local[i]!;
    const p1 = local[(i + 1) % local.length]!;
    cx += p0[1] * p1[2] - p0[2] * p1[1];
    cy += p0[2] * p1[0] - p0[0] * p1[2];
    cz += p0[0] * p1[1] - p0[1] * p1[0];
  }
  return 0.5 * Math.sqrt(cx * cx + cy * cy + cz * cz);
}

export function heightDelta(
  a: [number, number, number],
  b: [number, number, number],
): number {
  return Math.abs(b[2] - a[2]);
}

export function verticalDelta(
  a: [number, number, number],
  b: [number, number, number],
): number {
  return b[2] - a[2];
}
