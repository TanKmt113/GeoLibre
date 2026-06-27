import type { GeoFeature } from "../types/features.js";
import type { CommandContext, SurveyCommand } from "./command-bus.js";
import { assertLayerEditable } from "./edit-commands.js";
import { useFeatureStore } from "../store/feature-store.js";

function getLayerFeatures(layerId: string): GeoFeature[] {
  const data = useFeatureStore.getState().getLayerData(layerId);
  return data ? data.chunks.flat() : [];
}

function applyLayerFeatures(layerId: string, features: GeoFeature[]): void {
  useFeatureStore.getState().setLayerData(layerId, features);
}

export function createParcelLayerMutationCommand(
  layerId: string,
  label: string,
  prev: GeoFeature[],
  next: GeoFeature[],
): SurveyCommand {
  return {
    type: "parcel.layerMutation",
    label,
    payload: { layerId, prev, next },
    execute(ctx) {
      assertLayerEditable(layerId, ctx);
      ctx.applyMutation(() => applyLayerFeatures(layerId, next));
      ctx.bus.publish("parcel.edit.completed", {
        operation: label,
        featureIds: next.map((f) => f.id),
      });
    },
    undo(ctx) {
      assertLayerEditable(layerId, ctx);
      ctx.applyMutation(() => applyLayerFeatures(layerId, prev));
      ctx.bus.publish("parcel.edit.completed", {
        operation: "undo",
        featureIds: prev.map((f) => f.id),
      });
    },
  };
}

export function createSplitParcelCommand(
  layerId: string,
  prev: GeoFeature[],
  next: GeoFeature[],
): SurveyCommand {
  return createParcelLayerMutationCommand(layerId, "Split parcel", prev, next);
}

export function createMergeParcelCommand(
  layerId: string,
  prev: GeoFeature[],
  next: GeoFeature[],
): SurveyCommand {
  return createParcelLayerMutationCommand(layerId, "Merge parcels", prev, next);
}

export function createVertexEditCommand(
  layerId: string,
  prev: GeoFeature[],
  next: GeoFeature[],
): SurveyCommand {
  return createParcelLayerMutationCommand(layerId, "Edit parcel vertex", prev, next);
}
