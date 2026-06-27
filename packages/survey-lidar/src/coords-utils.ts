/** True when horizontal bounds look like WGS84 degrees (not projected meters). */
export function isLikelyGeographicBounds(
  bounds: readonly number[],
): boolean {
  if (bounds.length < 4) return false;
  const [minX, minY, maxX, maxY] = bounds;
  return (
    Number.isFinite(minX) &&
    Number.isFinite(minY) &&
    Number.isFinite(maxX) &&
    Number.isFinite(maxY) &&
    Math.abs(minX) <= 180 &&
    Math.abs(maxX) <= 180 &&
    Math.abs(minY) <= 90 &&
    Math.abs(maxY) <= 90 &&
    maxX > minX &&
    maxY > minY
  );
}
