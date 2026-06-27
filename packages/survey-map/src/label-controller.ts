import type { LabelRule, LayerNode } from "@survey/core";
import { getLayerLabelRules, symbolRegistry } from "@survey/core";
import type maplibregl from "maplibre-gl";
import type { LayerSpecification } from "maplibre-gl";

export interface LayerSnapshot {
  layer: LayerNode;
  zoom: number;
}

/** Evaluates label rules and syncs MapLibre symbol layers. */
export class LabelController {
  private rules: LabelRule[] = [];
  private synced = new Set<string>();

  setRules(rules: LabelRule[]): void {
    this.rules = rules;
  }

  evaluateScale(zoom: number): LabelRule[] {
    return this.rules.filter((rule) => {
      if (rule.minScale != null && zoom < rule.minScale) return false;
      if (rule.maxScale != null && zoom > rule.maxScale) return false;
      return true;
    });
  }

  syncMap(map: maplibregl.Map, layers: LayerNode[], zoom: number): void {
    const activeIds = new Set<string>();

    for (const layer of layers) {
      if (layer.type !== "vector" || !layer.visible) continue;
      const rules = getLayerLabelRules(layer.metadata);
      const visible = this.evaluateScale(zoom).filter((r) => r.layerId === layer.id);
      if (rules.length === 0) {
        this.removeLabels(map, layer.id);
        continue;
      }

      for (const rule of visible.length ? visible : rules.slice(0, 1)) {
        this.upsertLabelLayer(map, layer.id, rule);
        activeIds.add(`${layer.id}:${rule.id}`);
      }
      this.syncPointSymbols(map, layer.id);
      activeIds.add(`${layer.id}:symbols`);
    }

    for (const key of [...this.synced]) {
      if (!activeIds.has(key) && !key.endsWith(":symbols")) {
        const layerId = key.split(":")[0]!;
        this.removeLabels(map, layerId);
      }
    }
  }

  private upsertLabelLayer(
    map: maplibregl.Map,
    layerId: string,
    rule: LabelRule,
  ): void {
    const sourceId = `survey-source-${layerId}`;
    const labelId = `survey-layer-${layerId}-label-${rule.id}`;
    if (!map.getSource(sourceId)) return;

    const spec: LayerSpecification = {
      id: labelId,
      type: "symbol",
      source: sourceId,
      layout: {
        "text-field": expressionToTextField(rule.expression),
        "text-size": 12,
        "text-allow-overlap": false,
        "symbol-sort-key": -rule.priority,
        "symbol-placement": rule.placement === "line" ? "line" : "point",
        "text-rotate": rule.rotation === "field:bearing" ? ["get", "bearing"] : rule.rotation ?? 0,
        visibility: "visible",
      },
      paint: {
        "text-color": "#111827",
        ...(rule.halo
          ? { "text-halo-color": "#ffffff", "text-halo-width": 1.5 }
          : {}),
      },
      ...(rule.minScale != null ? { minzoom: rule.minScale } : {}),
      ...(rule.maxScale != null ? { maxzoom: rule.maxScale } : {}),
    };

    if (map.getLayer(labelId)) {
      map.removeLayer(labelId);
    }
    map.addLayer(spec);
    this.synced.add(`${layerId}:${rule.id}`);
  }

  private syncPointSymbols(map: maplibregl.Map, layerId: string): void {
    const sourceId = `survey-source-${layerId}`;
    const symbolLayerId = `survey-layer-${layerId}-symbols`;
    if (!map.getSource(sourceId)) return;

    const spec: LayerSpecification = {
      id: symbolLayerId,
      type: "symbol",
      source: sourceId,
      filter: ["has", "surveySymbolId"],
      layout: {
        "text-field": ["coalesce", ["get", "surveySymbolGlyph"], "●"],
        "text-size": ["*", 14, ["coalesce", ["get", "surveySymbolScale"], 1]],
        "text-rotate": ["coalesce", ["get", "surveySymbolRotation"], 0],
        "text-allow-overlap": true,
        visibility: "visible",
      },
      paint: {
        "text-color": "#1d4ed8",
      },
    };

    if (map.getLayer(symbolLayerId)) map.removeLayer(symbolLayerId);
    map.addLayer(spec);
    this.synced.add(`${layerId}:symbols`);
  }

  private removeLabels(map: maplibregl.Map, layerId: string): void {
    const prefix = `survey-layer-${layerId}-label-`;
    const style = map.getStyle();
    if (!style?.layers) return;
    for (const l of [...style.layers]) {
      if (l.id.startsWith(prefix) && map.getLayer(l.id)) {
        map.removeLayer(l.id);
      }
    }
    const symId = `survey-layer-${layerId}-symbols`;
    if (map.getLayer(symId)) map.removeLayer(symId);
    for (const key of [...this.synced]) {
      if (key.startsWith(`${layerId}:`)) this.synced.delete(key);
    }
  }

  destroy(map: maplibregl.Map): void {
    for (const key of [...this.synced]) {
      const layerId = key.split(":")[0]!;
      this.removeLabels(map, layerId);
    }
  }
}

function expressionToTextField(expression: string): maplibregl.ExpressionSpecification {
  const parts = expression.split("\n").map((line) => line.trim()).filter(Boolean);
  if (parts.length === 1) return fieldExpression(parts[0]!);
  const concat: maplibregl.ExpressionSpecification = ["concat"];
  for (let i = 0; i < parts.length; i += 1) {
    if (i > 0) concat.push("\n");
    concat.push(fieldExpression(parts[i]!));
  }
  return concat;
}

function fieldExpression(template: string): maplibregl.ExpressionSpecification {
  const match = template.match(/^\{(.+)\}$/);
  if (match) return ["to-string", ["get", match[1]!]];
  return template;
}

export function buildSymbolProperties(
  symbolId: string,
  rotation = 0,
  scale = 1,
): Record<string, unknown> {
  const sym = symbolRegistry.get(symbolId);
  return {
    surveySymbolId: symbolId,
    surveySymbolGlyph: sym?.glyph ?? "●",
    surveySymbolRotation: rotation,
    surveySymbolScale: scale * (sym?.defaultSizeM ?? 1),
  };
}
