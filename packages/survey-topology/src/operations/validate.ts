import OverlayOp from "jsts/org/locationtech/jts/operation/overlay/OverlayOp.js";
import IsValidOp from "jsts/org/locationtech/jts/operation/valid/IsValidOp.js";
import { readFeatureGeometry } from "../jsts-adapter.js";
import type {
  TopologyInputMap,
  TopologyIssue,
  TopologyResult,
  TopologyValidationReport,
} from "../types.js";

export function runValidate(input: TopologyInputMap["validate"]): TopologyResult {
  const report = validateFeatures(input.features);
  return {
    op: "validate",
    features: input.features,
    featureCount: input.features.length,
    validation: report,
  };
}

export function validateFeatures(features: GeoJSON.Feature[]): TopologyValidationReport {
  const issues: TopologyIssue[] = [];

  const validFeatures: GeoJSON.Feature[] = [];

  for (const feature of features) {
    const id = String(feature.id ?? feature.properties?.id ?? "unknown");
    if (!feature.geometry) {
      issues.push({
        featureId: id,
        code: "gap",
        message: "Feature has no geometry",
      });
      continue;
    }

    const geom = readFeatureGeometry(feature);
    if (!IsValidOp.isValid(geom)) {
      const err = new IsValidOp(geom).getValidationError();
      issues.push({
        featureId: id,
        code: "self-intersection",
        message: err?.getMessage() ?? "Invalid geometry",
        geometry: feature.geometry,
      });
      continue;
    }
    validFeatures.push(feature);
  }

  for (let i = 0; i < validFeatures.length; i++) {
    for (let j = i + 1; j < validFeatures.length; j++) {
      const a = validFeatures[i]!;
      const b = validFeatures[j]!;
      const idA = String(a.id ?? a.properties?.id ?? i);
      const idB = String(b.id ?? b.properties?.id ?? j);
      try {
        const ix = OverlayOp.intersection(
          readFeatureGeometry(a),
          readFeatureGeometry(b),
        );
        if (!ix.isEmpty() && ix.getDimension() === 2) {
          issues.push({
            featureId: idA,
            code: "overlap",
            message: `Overlaps feature ${idB}`,
          });
        }
      } catch {
        // Skip overlap probe when JSTS cannot node invalid/adjacent inputs
      }
    }
  }

  return { valid: issues.length === 0, issues };
}
