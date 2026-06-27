import type { GeoFeature } from "../types/features.js";
import type { CommandContext, SurveyCommand } from "./command-bus.js";
import { useCadStore } from "../store/cad-store.js";
import { useFeatureStore } from "../store/feature-store.js";

export function assertLayerEditable(layerId: string, ctx: CommandContext): void {
  const state = useCadStore.getState().layerStates.get(layerId);
  if (state?.locked) {
    ctx.bus.publish("edit.blocked", { reason: "locked", layerId });
    throw new Error("Layer is locked");
  }
  if (state?.frozen) {
    ctx.bus.publish("edit.blocked", { reason: "frozen", layerId });
    throw new Error("Layer is frozen");
  }
}

export function createUpdateFeatureGeometryCommand(
  layerId: string,
  featureId: string,
  prev: GeoFeature,
  next: GeoFeature,
): SurveyCommand {
  return {
    type: "edit.updateFeature",
    label: `Edit feature ${featureId}`,
    payload: { layerId, featureId, prev, next },
    execute(ctx) {
      assertLayerEditable(layerId, ctx);
      ctx.applyMutation(() => {
        useFeatureStore.getState().updateFeature(layerId, featureId, {
          geometry: next.geometry,
          properties: next.properties,
        });
      });
      ctx.bus.publish("edit.completed", {
        tool: "update",
        featureIds: [featureId],
      });
    },
    undo(ctx) {
      assertLayerEditable(layerId, ctx);
      ctx.applyMutation(() => {
        useFeatureStore.getState().updateFeature(layerId, featureId, {
          geometry: prev.geometry,
          properties: prev.properties,
        });
      });
      ctx.bus.publish("edit.completed", {
        tool: "undo",
        featureIds: [featureId],
      });
    },
  };
}
