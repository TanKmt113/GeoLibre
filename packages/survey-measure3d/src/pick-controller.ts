import type maplibregl from "maplibre-gl";

export interface DeckPicker {
  pick(x: number, y: number): unknown;
}

export interface PickControllerDeps {
  map: maplibregl.Map;
  deck: DeckPicker;
  sampleElevation?: (lngLat: [number, number]) => Promise<number | null>;
}

export async function pick3dPoint(
  deps: PickControllerDeps,
  screenX: number,
  screenY: number,
): Promise<[number, number, number] | null> {
  const hit = deps.deck.pick(screenX, screenY) as {
    object?: { position?: [number, number, number] };
  } | null;
  if (hit?.object?.position) {
    return hit.object.position;
  }

  const lngLat = deps.map.unproject([screenX, screenY]);
  const z =
    (await deps.sampleElevation?.([lngLat.lng, lngLat.lat])) ??
    deps.map.queryTerrainElevation?.(lngLat) ??
    0;
  return [lngLat.lng, lngLat.lat, typeof z === "number" ? z : 0];
}
