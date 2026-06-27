import type { TopologyValidationReport } from "@survey/topology";
import { validateFeatures } from "@survey/topology";

/** Pre-commit topology validation for parcel edits. */
export function runTopologyGuard(
  features: GeoJSON.Feature[],
): TopologyValidationReport {
  return validateFeatures(features);
}

export function isTopologyValid(report: TopologyValidationReport): boolean {
  return report.valid;
}
