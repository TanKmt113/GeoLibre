/** Surveying math helpers — azimuth clockwise from north. */
export function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function radToDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

export function normalizeAzimuth(deg: number): number {
  const n = deg % 360;
  return n < 0 ? n + 360 : n;
}

export function deltaFromAzimuth(
  bearingDeg: number,
  distance: number,
): { dE: number; dN: number } {
  const r = degToRad(bearingDeg);
  return { dE: distance * Math.sin(r), dN: distance * Math.cos(r) };
}
