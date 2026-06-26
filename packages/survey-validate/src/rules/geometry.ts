import type { ValidationFinding } from "@survey/core";
import type { RuleInput } from "../types.js";

function ringPointCount(ring: number[][]): number {
  if (ring.length < 2) return ring.length;
  const first = ring[0];
  const last = ring[ring.length - 1];
  const closed =
    first &&
    last &&
    first[0] === last[0] &&
    first[1] === last[1];
  return closed ? ring.length - 1 : ring.length;
}

export function checkGeometryRules(input: RuleInput): ValidationFinding[] {
  const findings: ValidationFinding[] = [];

  for (const feature of input.features) {
    const id = feature.id;
    const g = feature.geometry;

    if (!g) {
      findings.push({
        code: "NULL_GEOMETRY",
        severity: "error",
        message: "Feature has no geometry",
        featureId: id,
      });
      continue;
    }

    if (g.type === "Point") {
      const [x, y] = g.coordinates;
      if (!Number.isFinite(x) || !Number.isFinite(y)) {
        findings.push({
          code: "MISSING_COORDINATES",
          severity: "error",
          message: "Point has invalid coordinates",
          featureId: id,
        });
      }
      if (x === 0 && y === 0) {
        findings.push({
          code: "SUSPICIOUS_COORDINATES",
          severity: "warning",
          message: "Point at null island (0, 0) — check CRS",
          featureId: id,
        });
      }
    }

    if (g.type === "Polygon") {
      for (const ring of g.coordinates) {
        const verts = ringPointCount(ring);
        if (verts < 3) {
          findings.push({
            code: "DEGENERATE_POLYGON",
            severity: "error",
            message: "Polygon ring has too few distinct vertices",
            featureId: id,
          });
        }
        const unique = new Set(ring.map(([x, y]) => `${x},${y}`));
        if (unique.size < 3) {
          findings.push({
            code: "DEGENERATE_POLYGON",
            severity: "error",
            message: "Polygon ring is degenerate (repeated vertices)",
            featureId: id,
          });
        }
      }
    }
  }

  return findings;
}
