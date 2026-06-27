export interface PointPickResult {
  index: number;
  position: [number, number, number];
  classification?: number;
  intensity?: number;
}

export interface DeckPicker {
  pick(x: number, y: number): unknown;
}

export function pickPointFromDeck(
  deck: DeckPicker,
  x: number,
  y: number,
): PointPickResult | null {
  const hit = deck.pick(x, y) as {
    object?: {
      index?: number;
      position?: [number, number, number];
      classification?: number;
      intensity?: number;
    };
  } | null;
  const obj = hit?.object;
  if (!obj?.position) return null;
  return {
    index: obj.index ?? -1,
    position: obj.position,
    classification: obj.classification,
    intensity: obj.intensity,
  };
}
