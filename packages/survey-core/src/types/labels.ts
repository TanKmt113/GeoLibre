/** Dynamic label rule persisted on layer metadata (`labelRules`). */
export interface LabelRule {
  id: string;
  layerId: string;
  expression: string;
  minScale?: number;
  maxScale?: number;
  priority: number;
  rotation?: number | "field:bearing";
  halo: boolean;
  placement: "point" | "line" | "polygon";
}

export function getLayerLabelRules(
  metadata: Record<string, unknown>,
): LabelRule[] {
  const rules = metadata.labelRules;
  return Array.isArray(rules) ? (rules as LabelRule[]) : [];
}
