import type { ValidationFinding } from "@survey/core";
import type { RuleInput } from "../types.js";
import { checkCrsRules } from "./crs.js";
import { checkDuplicatePoints } from "./duplicates.js";
import { checkGeometryRules } from "./geometry.js";

export { checkCrsRules } from "./crs.js";
export { checkDuplicatePoints } from "./duplicates.js";
export { checkGeometryRules } from "./geometry.js";

/** Run all validation rules and return combined findings. */
export function runValidationRules(input: RuleInput): ValidationFinding[] {
  return [
    ...checkCrsRules(input),
    ...checkGeometryRules(input),
    ...checkDuplicatePoints(input),
  ];
}
