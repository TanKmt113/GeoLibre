import type {
  ColumnMapping,
  GeoFeature,
  ImportIssue,
  ImportUserOptions,
} from "@survey/core";

export function decodeCsvText(buffer: ArrayBuffer, encoding: ImportUserOptions["encoding"]): string {
  if (encoding === "ansi") {
    try {
      return new TextDecoder("windows-1252").decode(buffer);
    } catch {
      return new TextDecoder("utf-8").decode(buffer);
    }
  }
  return new TextDecoder("utf-8").decode(buffer);
}

export function rowsToPointFeatures(
  rows: Record<string, string>[],
  mapping: ColumnMapping,
  startIndex = 0,
): { features: GeoFeature[]; issues: ImportIssue[] } {
  const features: GeoFeature[] = [];
  const issues: ImportIssue[] = [];

  rows.forEach((row, i) => {
    const x = parseFloat(row[mapping.x] ?? "");
    const y = parseFloat(row[mapping.y] ?? "");
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      issues.push({
        code: "MISSING_COORDINATES",
        message: `Invalid coordinates at row ${startIndex + i + 1}`,
        row: startIndex + i + 1,
      });
      return;
    }
    const z = mapping.z ? parseFloat(row[mapping.z] ?? "") : undefined;
    const coords: number[] = Number.isFinite(z) ? [x, y, z!] : [x, y];
    features.push({
      id: `row-${startIndex + i}`,
      type: "Feature",
      geometry: { type: "Point", coordinates: coords },
      properties: { ...row },
      layerId: "",
    });
  });

  return { features, issues };
}

export function validateTabularRows(
  features: GeoFeature[],
  issues: ImportIssue[],
): { valid: boolean; errors: ImportIssue[]; warnings: ImportIssue[] } {
  const errors: ImportIssue[] = [];
  const warnings = [...issues];
  if (features.length === 0) {
    errors.push({ code: "EMPTY_FILE", message: "No valid point rows" });
  }
  return { valid: errors.length === 0, errors, warnings };
}
