import type { LayerNode, StyleDefinition } from "@survey/core";
import { cadLayerEffectiveVisible, useCadStore } from "@survey/core";
import { cadColorToHex, ensureMapVisibleColor } from "@survey/cad";

type LayerMeta = LayerNode["metadata"] & {
  style?: StyleDefinition;
  cadMetadata?: { color?: number; linetype?: string; cadLayerName?: string };
};

/** Merge live CAD store overrides into the project layer style for MapLibre. */
export function resolveCadMapStyle(layer: LayerNode): StyleDefinition {
  const meta = layer.metadata as LayerMeta;
  const base = structuredClone(
    (meta.style ?? { geometryType: "mixed" }) as StyleDefinition,
  );
  const layerName = meta.cadMetadata?.cadLayerName;
  applyVisibleColors(base, layerName);
  const cadState = useCadStore.getState().layerStates.get(layer.id);
  if (!cadState) return base;

  if (cadState.color != null) {
    const hex = cadColorToHex(cadState.color, layerName);
    if (base.point) base.point.color = hex;
    if (base.line) base.line.color = hex;
    if (base.polygon) {
      base.polygon.fillColor = hex;
      base.polygon.strokeColor = hex;
    }
    if (base.label) base.label.color = hex;
  } else if (meta.cadMetadata?.cadLayerName) {
    const hex = cadColorToHex(undefined, meta.cadMetadata.cadLayerName);
    if (base.point) base.point.color = hex;
    if (base.line) base.line.color = hex;
    if (base.polygon) {
      base.polygon.fillColor = hex;
      base.polygon.strokeColor = hex;
    }
    if (base.label) base.label.color = hex;
  }

  const opacity = cadState.opacity;
  if (opacity != null) {
    if (base.point) base.point.opacity = opacity;
    if (base.line) base.line.opacity = opacity;
    if (base.polygon) {
      const baseFill = base.polygon.fillOpacity ?? 0;
      base.polygon.fillOpacity = baseFill > 0 ? baseFill * opacity : 0;
    }
  }

  const width =
    cadState.lineweight != null ? Math.max(0.5, cadState.lineweight / 25) : undefined;
  if (width != null) {
    if (base.line) base.line.width = width;
    if (base.polygon) base.polygon.strokeWidth = width;
  }

  return base;
}

export function resolveCadLinetype(layer: LayerNode): string | undefined {
  const cadState = useCadStore.getState().layerStates.get(layer.id);
  if (cadState?.linetype) return cadState.linetype;
  const meta = layer.metadata as LayerMeta;
  return meta.cadMetadata?.linetype;
}

export function resolveCadMapVisible(layer: LayerNode): boolean {
  if (!layer.visible) return false;
  const cadState = useCadStore.getState().layerStates.get(layer.id);
  return cadLayerEffectiveVisible(cadState);
}

export function linetypeToDashArray(linetype?: string): number[] | undefined {
  if (!linetype || linetype === "CONTINUOUS") return undefined;
  const upper = linetype.toUpperCase();
  if (upper.includes("DOT")) return [1, 3];
  if (upper.includes("DASH")) return [6, 3];
  return undefined;
}

function applyVisibleColors(
  style: StyleDefinition,
  layerName?: string,
): void {
  if (style.point?.color) {
    style.point.color = ensureMapVisibleColor(style.point.color, layerName);
  }
  if (style.line?.color) {
    style.line.color = ensureMapVisibleColor(style.line.color, layerName);
  }
  if (style.polygon) {
    style.polygon.fillColor = ensureMapVisibleColor(
      style.polygon.fillColor,
      layerName,
    );
    style.polygon.strokeColor = ensureMapVisibleColor(
      style.polygon.strokeColor,
      layerName,
    );
  }
  if (style.label?.color) {
    style.label.color = ensureMapVisibleColor(style.label.color, layerName);
  }
}
