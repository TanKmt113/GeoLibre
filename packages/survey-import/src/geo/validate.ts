import type { GeoFeature, ImportIssue, ValidationResult } from "@survey/core";

export function validateFeatureCollection(
  data: unknown,
): ValidationResult {
  const errors: ImportIssue[] = [];
  const warnings: ImportIssue[] = [];

  if (!data || typeof data !== "object") {
    errors.push({
      code: "INVALID_JSON",
      message: "Not a valid object",
    });
    return { valid: false, errors, warnings };
  }

  const fc = data as GeoJSON.FeatureCollection;
  if (fc.type !== "FeatureCollection" || !Array.isArray(fc.features)) {
    errors.push({
      code: "INVALID_JSON",
      message: "Expected FeatureCollection",
    });
    return { valid: false, errors, warnings };
  }

  if (fc.features.length === 0) {
    errors.push({ code: "EMPTY_FILE", message: "No features found" });
    return { valid: false, errors, warnings };
  }

  for (const f of fc.features) {
    if (!f.geometry) {
      warnings.push({
        code: "INVALID_GEOMETRY",
        message: "Feature missing geometry",
        featureId: String(f.id ?? ""),
      });
    }
  }

  return { valid: errors.length === 0, errors, warnings };
}

export function featuresFromCollection(
  fc: GeoJSON.FeatureCollection,
  layerId = "",
): GeoFeature[] {
  return fc.features.map((f, i) => ({
    id: String(f.id ?? `feature-${i}`),
    type: "Feature",
    geometry: f.geometry ?? null,
    properties: (f.properties ?? {}) as Record<string, unknown>,
    layerId,
  }));
}
