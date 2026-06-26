import type { LayerNode } from "../types/index.js";
import type { CommandContext, SurveyCommand } from "./command-bus.js";

export function createAddLayerCommand(layer: LayerNode): SurveyCommand {
  let removed = false;
  return {
    type: "layer.add",
    label: `Add layer ${layer.name}`,
    payload: layer,
    execute(ctx) {
      ctx.applyMutation(() => {
        const store = getProjectFromCtx(ctx);
        store.setLayers([...store.layers, layer]);
      });
      ctx.bus.publish("layer.added", {
        layerId: layer.id,
        layerType: layer.type,
      });
    },
    undo(ctx) {
      if (removed) return;
      ctx.applyMutation(() => {
        const store = getProjectFromCtx(ctx);
        store.removeLayer(layer.id);
      });
      ctx.bus.publish("layer.removed", { layerId: layer.id });
      removed = true;
    },
  };
}

export function createDeleteLayerCommand(
  layerId: string,
  snapshot: LayerNode,
): SurveyCommand {
  return {
    type: "layer.delete",
    label: `Delete layer ${snapshot.name}`,
    payload: { layerId, snapshot },
    execute(ctx) {
      ctx.applyMutation(() => getProjectFromCtx(ctx).removeLayer(layerId));
      ctx.bus.publish("layer.removed", { layerId });
    },
    undo(ctx) {
      ctx.applyMutation(() => {
        const store = getProjectFromCtx(ctx);
        store.setLayers([...store.layers, snapshot]);
      });
      ctx.bus.publish("layer.added", {
        layerId: snapshot.id,
        layerType: snapshot.type,
      });
    },
  };
}

export function createRenameLayerCommand(
  layerId: string,
  name: string,
  prevName: string,
): SurveyCommand {
  return {
    type: "layer.rename",
    label: `Rename layer to ${name}`,
    payload: { layerId, name, prevName },
    execute(ctx) {
      ctx.applyMutation(() =>
        getProjectFromCtx(ctx).updateLayer(layerId, { name }),
      );
      ctx.bus.publish("layer.updated", { layerId, patch: { name } });
    },
    undo(ctx) {
      ctx.applyMutation(() =>
        getProjectFromCtx(ctx).updateLayer(layerId, { name: prevName }),
      );
      ctx.bus.publish("layer.updated", { layerId, patch: { name: prevName } });
    },
  };
}

export function createSetVisibilityCommand(
  layerId: string,
  visible: boolean,
  prev: boolean,
): SurveyCommand {
  return {
    type: "layer.setVisibility",
    label: visible ? "Show layer" : "Hide layer",
    payload: { layerId, visible, prev },
    execute(ctx) {
      ctx.applyMutation(() =>
        getProjectFromCtx(ctx).updateLayer(layerId, { visible }),
      );
      ctx.bus.publish("layer.updated", { layerId, patch: { visible } });
    },
    undo(ctx) {
      ctx.applyMutation(() =>
        getProjectFromCtx(ctx).updateLayer(layerId, { visible: prev }),
      );
      ctx.bus.publish("layer.updated", { layerId, patch: { visible: prev } });
    },
  };
}

export function createSetOpacityCommand(
  layerId: string,
  opacity: number,
  prev: number,
): SurveyCommand {
  return {
    type: "layer.setOpacity",
    label: "Change layer opacity",
    payload: { layerId, opacity, prev },
    execute(ctx) {
      ctx.applyMutation(() =>
        getProjectFromCtx(ctx).updateLayer(layerId, { opacity }),
      );
      ctx.bus.publish("layer.updated", { layerId, patch: { opacity } });
    },
    undo(ctx) {
      ctx.applyMutation(() =>
        getProjectFromCtx(ctx).updateLayer(layerId, { opacity: prev }),
      );
      ctx.bus.publish("layer.updated", { layerId, patch: { opacity: prev } });
    },
  };
}

/** Host injects project store accessor via applyMutation closure. */
type ProjectStoreApi = {
  layers: LayerNode[];
  setLayers: (layers: LayerNode[]) => void;
  removeLayer: (id: string) => void;
  updateLayer: (id: string, patch: Partial<LayerNode>) => void;
};

let projectStoreRef: ProjectStoreApi | null = null;

export function bindProjectStore(store: ProjectStoreApi): void {
  projectStoreRef = store;
}

function getProjectFromCtx(_ctx: CommandContext): ProjectStoreApi {
  if (!projectStoreRef) {
    throw new Error("Project store not bound to CommandBus");
  }
  return projectStoreRef;
}
