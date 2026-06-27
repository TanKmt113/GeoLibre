import {
  useCadStore,
  useProjectStore,
  type GeometryType,
  type LayerNode,
  type LayerStateEntry,
  type StyleDefinition,
} from "@survey/core";
import { buildCadStyle } from "./styles/cad-style.js";
import type { CadLayerMetadata } from "./types.js";

type LayerMeta = LayerNode["metadata"] & {
  cadMetadata?: CadLayerMetadata;
  geometryType?: GeometryType | "mixed" | "unknown";
  style?: StyleDefinition;
};

/** Seed CAD store from a newly imported layer. */
export function initCadLayerFromImport(layer: LayerNode): void {
  const meta = layer.metadata as LayerMeta;
  const cad = meta.cadMetadata;
  if (!cad) return;
  useCadStore.getState().ensureLayerState(layer.id, {
    visible: layer.visible,
    frozen: cad.frozen,
    locked: cad.locked,
    color: cad.color,
    linetype: cad.linetype,
    lineweight: cad.lineweight,
    opacity: layer.opacity,
  });
}

/** Push CAD layer state into the project layer (visibility, style, metadata). */
export function applyCadLayerStateToProject(layerId: string): void {
  const state = useCadStore.getState().layerStates.get(layerId);
  const layer = useProjectStore.getState().layers.find((l) => l.id === layerId);
  if (!layer) return;

  const meta = layer.metadata as LayerMeta;
  const geometryType = meta.geometryType ?? "mixed";
  const cadLayerName = meta.cadMetadata?.cadLayerName ?? layer.name;
  const style = buildCadStyle(
    geometryType,
    state?.color ?? meta.cadMetadata?.color,
    { layerName: cadLayerName },
  );
  applyStyleOverrides(style, state);

  const cadMetadata: CadLayerMetadata = {
    ...(meta.cadMetadata ?? { cadLayerName: layer.name, frozen: false, locked: false, plot: true }),
    frozen: state?.frozen ?? meta.cadMetadata?.frozen ?? false,
    locked: state?.locked ?? meta.cadMetadata?.locked ?? false,
    color: state?.color ?? meta.cadMetadata?.color,
    linetype: state?.linetype ?? meta.cadMetadata?.linetype,
    lineweight: state?.lineweight ?? meta.cadMetadata?.lineweight,
  };

  useProjectStore.getState().updateLayer(layerId, {
    visible: state ? state.visible && !state.frozen : layer.visible,
    opacity: state?.opacity ?? layer.opacity,
    metadata: {
      ...layer.metadata,
      cadMetadata,
      style,
    },
  });
}

/** Re-apply every CAD layer state entry to the project store (after snapshot restore). */
export function applyAllCadLayerStatesToProject(): void {
  for (const entry of useCadStore.getState().layerStates.values()) {
    applyCadLayerStateToProject(entry.layerId);
  }
}

function applyStyleOverrides(
  style: StyleDefinition,
  state: LayerStateEntry | undefined,
): void {
  if (!state) return;
  const opacity = state.opacity;
  const width = state.lineweight != null ? Math.max(0.5, state.lineweight / 25) : undefined;

  if (style.point && opacity != null) style.point.opacity = opacity;
  if (style.line) {
    if (opacity != null) style.line.opacity = opacity;
    if (width != null) style.line.width = width;
  }
  if (style.polygon) {
    if (opacity != null) {
      const baseFill = style.polygon.fillOpacity ?? 0;
      style.polygon.fillOpacity = baseFill > 0 ? baseFill * opacity : 0;
    }
    if (width != null) style.polygon.strokeWidth = width;
  }
}
