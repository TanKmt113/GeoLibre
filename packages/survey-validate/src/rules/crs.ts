import type { ValidationFinding } from "@survey/core";
import type { RuleInput } from "../types.js";

export function checkCrsRules(input: RuleInput): ValidationFinding[] {
  if (input.context.crsAssigned) return [];
  return [
    {
      code: "MISSING_CRS",
      severity: "warning",
      message: "Layer has no coordinate reference system assigned",
    },
  ];
}
