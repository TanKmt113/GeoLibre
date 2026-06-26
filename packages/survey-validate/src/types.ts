import type { GeoFeature } from "@survey/core";

export interface ValidationContext {
  layerId: string;
  crsAssigned: boolean;
}

export interface RuleInput {
  features: GeoFeature[];
  context: ValidationContext;
}
