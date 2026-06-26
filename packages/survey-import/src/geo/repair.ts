import type { GeoFeature } from "@survey/core";

/** Stub — full repair deferred to Phase 3. */
export interface GeometryRepair {
  repair(feature: GeoFeature): GeoFeature;
}

export const noopRepair: GeometryRepair = {
  repair: (feature) => feature,
};
