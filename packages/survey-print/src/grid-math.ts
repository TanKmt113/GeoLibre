import type { MapFrameSpec } from "./types.js";

/** Web-Mercator meters per pixel at a given zoom and latitude. */
export function metersPerPixel(zoom: number, lat: number): number {
  return (156543.03392 * Math.cos((lat * Math.PI) / 180)) / 2 ** zoom;
}

export function computeScaleBarMeters(mapFrame: MapFrameSpec, maxWidthMm: number): number {
  const mpp = metersPerPixel(mapFrame.zoom, mapFrame.center[1]);
  const pxPerMm = 96 / 25.4;
  const meters = mpp * maxWidthMm * pxPerMm;
  const magnitude = 10 ** Math.floor(Math.log10(Math.max(meters, 1)));
  return Math.round(meters / magnitude) * magnitude;
}

/** Format grid axis labels (VN-2000 easting/northing or WGS84 degrees). */
export function formatGridLabel(
  lng: number,
  lat: number,
  labelFormat: string,
  intervalM: number,
): string {
  if (labelFormat.toLowerCase().includes("vn2000")) {
    const easting = Math.round((lng - 105) * 111320 / intervalM) * intervalM + 500000;
    const northing = Math.round(lat * 111320 / intervalM) * intervalM + 2000000;
    return `E${easting} N${northing}`;
  }
  return `${lng.toFixed(4)}°, ${lat.toFixed(4)}°`;
}
