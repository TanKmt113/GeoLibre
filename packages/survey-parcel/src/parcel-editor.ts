import type { TopologyValidationReport } from "@survey/topology";
import type {
  ParcelEditResult,
  ParcelMergeInput,
  ParcelSplitInput,
  VertexEditInput,
} from "./types.js";
import { isTopologyValid, runTopologyGuard } from "./topology-guard.js";

const AREA_TOLERANCE_RATIO = 1e-5;

export interface ParcelEditorCallbacks {
  splitPolygon: (
    polygon: GeoJSON.Feature,
    cutter: GeoJSON.LineString,
  ) => GeoJSON.Feature[];
  mergePolygons: (features: GeoJSON.Feature[]) => GeoJSON.Feature[];
  isLayerEditable: (layerId: string) => boolean;
}

function ringArea(ring: GeoJSON.Position[]): number {
  let sum = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const [x0, y0] = ring[i]!;
    const [x1, y1] = ring[i + 1]!;
    sum += x0 * y1 - x1 * y0;
  }
  return Math.abs(sum) / 2;
}

function featureArea(feature: GeoJSON.Feature): number {
  const g = feature.geometry;
  if (!g || g.type !== "Polygon") return 0;
  return ringArea(g.coordinates[0] ?? []);
}

function fail(
  code: string,
  message: string,
  report: TopologyValidationReport,
): ParcelEditResult {
  return {
    success: false,
    topologyReport: report,
    error: { code, message },
  };
}

function checkAreaConservation(original: number, parts: number[]): boolean {
  if (original <= 0) return false;
  const sum = parts.reduce((a, b) => a + b, 0);
  return Math.abs(sum - original) / original <= AREA_TOLERANCE_RATIO;
}

/** Cadastral parcel editor with topology guard and area conservation. */
export class ParcelEditor {
  constructor(
    private layerId: string,
    private callbacks: ParcelEditorCallbacks,
  ) {}

  split(
    feature: GeoJSON.Feature,
    input: ParcelSplitInput,
  ): ParcelEditResult {
    if (!this.callbacks.isLayerEditable(this.layerId)) {
      return fail(
        "PARCEL_LOCKED_LAYER",
        "Layer is locked or frozen",
        { valid: false, issues: [] },
      );
    }
    if (!feature.geometry || feature.geometry.type !== "Polygon") {
      return fail(
        "PARCEL_INVALID_CUT",
        "Feature is not a polygon",
        { valid: false, issues: [] },
      );
    }

    const originalArea = featureArea(feature);
    let parts: GeoJSON.Feature[];
    try {
      parts = this.callbacks.splitPolygon(feature, input.cutLine);
    } catch (e) {
      return fail(
        "PARCEL_INVALID_CUT",
        e instanceof Error ? e.message : "Split failed",
        { valid: false, issues: [] },
      );
    }

    if (parts.length < 2) {
      return fail(
        "PARCEL_INVALID_CUT",
        "Cut line did not split parcel into two parts",
        { valid: false, issues: [] },
      );
    }

    const report = runTopologyGuard(parts);
    if (!isTopologyValid(report)) {
      return fail("PARCEL_TOPOLOGY_FAIL", "Split result has topology issues", report);
    }

    const areas = parts.map(featureArea);
    if (!checkAreaConservation(originalArea, areas)) {
      return fail(
        "PARCEL_AREA_MISMATCH",
        "Split areas do not sum to original parcel area",
        report,
      );
    }

    return {
      success: true,
      newFeatureIds: parts.map(() => crypto.randomUUID()),
      removedFeatureIds: [input.featureId],
      areaDelta: areas.reduce((a, b) => a + b, 0) - originalArea,
      topologyReport: report,
    };
  }

  merge(
    features: GeoJSON.Feature[],
    input: ParcelMergeInput,
  ): ParcelEditResult {
    if (!this.callbacks.isLayerEditable(this.layerId)) {
      return fail(
        "PARCEL_LOCKED_LAYER",
        "Layer is locked or frozen",
        { valid: false, issues: [] },
      );
    }
    const selected = features.filter((f) => {
      const fid = String(f.id ?? f.properties?.parcelId ?? "");
      return input.featureIds.includes(fid);
    });
    if (selected.length < 2) {
      return fail(
        "PARCEL_MERGE_INVALID",
        "Select at least two parcels to merge",
        { valid: false, issues: [] },
      );
    }

    const originalArea = selected.reduce((sum, f) => sum + featureArea(f), 0);
    let merged: GeoJSON.Feature;
    try {
      merged = this.callbacks.mergePolygons(selected);
    } catch (e) {
      return fail(
        "PARCEL_MERGE_INVALID",
        e instanceof Error ? e.message : "Merge failed",
        { valid: false, issues: [] },
      );
    }

    const report = runTopologyGuard([merged]);
    if (!isTopologyValid(report)) {
      return fail("PARCEL_TOPOLOGY_FAIL", "Merged parcel is invalid", report);
    }

    const mergedArea = featureArea(merged);
    if (!checkAreaConservation(originalArea, [mergedArea])) {
      return fail(
        "PARCEL_AREA_MISMATCH",
        "Merged area does not match source parcels",
        report,
      );
    }

    return {
      success: true,
      newFeatureIds: [crypto.randomUUID()],
      removedFeatureIds: input.featureIds,
      areaDelta: mergedArea - originalArea,
      topologyReport: report,
    };
  }

  editVertex(
    feature: GeoJSON.Feature,
    input: VertexEditInput,
  ): ParcelEditResult {
    if (!this.callbacks.isLayerEditable(this.layerId)) {
      return fail(
        "PARCEL_LOCKED_LAYER",
        "Layer is locked or frozen",
        { valid: false, issues: [] },
      );
    }
    if (!feature.geometry || feature.geometry.type !== "Polygon") {
      return fail(
        "PARCEL_VERTEX_INVALID",
        "Feature is not a polygon",
        { valid: false, issues: [] },
      );
    }

    const ring = [...(feature.geometry.coordinates[0] ?? [])];
    const originalArea = ringArea(ring);

    if (input.operation === "vertex-move") {
      if (input.vertexIndex < 0 || input.vertexIndex >= ring.length - 1) {
        return fail(
          "PARCEL_VERTEX_INVALID",
          "Vertex index out of range",
          { valid: false, issues: [] },
        );
      }
      ring[input.vertexIndex] = input.position;
      if (input.vertexIndex === 0) ring[ring.length - 1] = input.position;
    } else if (input.operation === "vertex-delete") {
      if (ring.length <= 4) {
        return fail(
          "PARCEL_VERTEX_INVALID",
          "Cannot delete vertex — minimum 3 corners required",
          { valid: false, issues: [] },
        );
      }
      ring.splice(input.vertexIndex, 1);
      if (input.vertexIndex === 0) ring[ring.length - 1] = ring[0]!;
    } else {
      ring.splice(input.vertexIndex, 0, input.position);
      ring[ring.length - 1] = ring[0]!;
    }

    const edited: GeoJSON.Feature = {
      ...feature,
      geometry: { type: "Polygon", coordinates: [ring] },
    };
    const report = runTopologyGuard([edited]);
    if (!isTopologyValid(report)) {
      return fail("PARCEL_TOPOLOGY_FAIL", "Vertex edit produced invalid geometry", report);
    }

    if (input.operation === "vertex-move") {
      const nextArea = featureArea(edited);
      if (!checkAreaConservation(originalArea, [nextArea])) {
        return fail(
          "PARCEL_AREA_MISMATCH",
          "Vertex move changed area beyond tolerance",
          report,
        );
      }
    }

    return {
      success: true,
      newFeatureIds: [String(feature.id ?? crypto.randomUUID())],
      removedFeatureIds: [],
      topologyReport: report,
    };
  }
}

export function buildSplitFeatures(
  source: GeoJSON.Feature,
  parts: GeoJSON.Feature[],
  newIds: string[],
): GeoJSON.Feature[] {
  return parts.map((part, i) => ({
    type: "Feature",
    id: newIds[i]!,
    properties: {
      ...source.properties,
      parcelId: `${source.properties?.parcelId ?? "LOT"}-${i + 1}`,
      splitFrom: source.properties?.parcelId,
    },
    geometry: part.geometry!,
  }));
}

export { ringArea, featureArea, checkAreaConservation };
