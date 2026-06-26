import type { ValidationFinding } from "@survey/core";
import type { RuleInput } from "../types.js";

const COORD_PRECISION = 6;

function coordKey(feature: RuleInput["features"][number]): string | null {
  const g = feature.geometry;
  if (!g || g.type !== "Point") return null;
  const [x, y] = g.coordinates;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  return `${x.toFixed(COORD_PRECISION)},${y.toFixed(COORD_PRECISION)}`;
}

export function checkDuplicatePoints(input: RuleInput): ValidationFinding[] {
  const buckets = new Map<string, string[]>();

  for (const feature of input.features) {
    const key = coordKey(feature);
    if (!key) continue;
    const ids = buckets.get(key) ?? [];
    ids.push(feature.id);
    buckets.set(key, ids);
  }

  const findings: ValidationFinding[] = [];
  for (const ids of buckets.values()) {
    if (ids.length < 2) continue;
    for (const featureId of ids) {
      findings.push({
        code: "DUPLICATE_POINT",
        severity: "warning",
        message: `Duplicate coordinates (${ids.length} features at same location)`,
        featureId,
      });
    }
  }
  return findings;
}
