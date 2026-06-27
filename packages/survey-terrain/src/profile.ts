import type { DemGrid } from "./dem-loader.js";
import { sampleElevation } from "./elevation-query.js";
import type { ProfileSample } from "./types.js";

function haversineM(a: [number, number], b: [number, number]): number {
  const R = 6371000;
  const dLat = ((b[1] - a[1]) * Math.PI) / 180;
  const dLng = ((b[0] - a[0]) * Math.PI) / 180;
  const lat1 = (a[1] * Math.PI) / 180;
  const lat2 = (b[1] * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function resampleProfile(
  grid: DemGrid,
  line: GeoJSON.Position[],
  stepM: number,
): ProfileSample[] {
  if (line.length < 2) return [];
  const samples: ProfileSample[] = [];
  let chainage = 0;
  let prev = line[0] as [number, number];

  const pushSample = (lngLat: [number, number], distanceM: number) => {
    const elevationM = sampleElevation(grid, lngLat);
    if (elevationM == null) return;
    samples.push({ distanceM, elevationM, lngLat });
  };

  pushSample(prev, 0);

  for (let i = 1; i < line.length; i++) {
    const next = line[i] as [number, number];
    const segLen = haversineM(prev, next);
    if (segLen <= 0) continue;
    let walked = stepM - (chainage % stepM || 0);
    if (walked <= 0 || walked > stepM) walked = stepM;
    while (walked < segLen) {
      const t = walked / segLen;
      const lng = prev[0] + (next[0] - prev[0]) * t;
      const lat = prev[1] + (next[1] - prev[1]) * t;
      chainage += walked;
      pushSample([lng, lat], chainage);
      walked += stepM;
    }
    chainage += segLen - (walked - stepM);
    prev = next;
  }

  return samples;
}
