import assert from "node:assert/strict";
import { describe, it, beforeEach } from "node:test";
import {
  cadLayerEffectiveVisible,
  useCadStore,
  type LayerStateEntry,
} from "../../../packages/survey-core/src/store/cad-store.ts";

describe("CAD layer store", () => {
  beforeEach(() => {
    useCadStore.setState({ layerStates: new Map(), snapshots: [] });
  });

  it("toggles visibility, frozen, and locked", () => {
    const id = "layer-1";
    useCadStore.getState().ensureLayerState(id);
    useCadStore.getState().toggleFrozen(id);
    assert.equal(useCadStore.getState().layerStates.get(id)?.frozen, true);
    useCadStore.getState().toggleLocked(id);
    assert.equal(useCadStore.getState().layerStates.get(id)?.locked, true);
    useCadStore.getState().toggleVisibility(id);
    assert.equal(useCadStore.getState().layerStates.get(id)?.visible, false);
  });

  it("computes effective visibility", () => {
    const visible: LayerStateEntry = {
      layerId: "a",
      visible: true,
      frozen: false,
      locked: false,
    };
    const frozen: LayerStateEntry = { ...visible, frozen: true };
    assert.equal(cadLayerEffectiveVisible(visible), true);
    assert.equal(cadLayerEffectiveVisible(frozen), false);
    assert.equal(cadLayerEffectiveVisible(undefined), true);
  });

  it("saves and restores snapshots", () => {
    useCadStore.getState().setLayerState("l1", { visible: false, frozen: true, locked: false });
    const snap = useCadStore.getState().saveSnapshot("test");
    useCadStore.getState().setLayerState("l1", { visible: true, frozen: false });
    useCadStore.getState().restoreSnapshot(snap.id);
    const state = useCadStore.getState().layerStates.get("l1");
    assert.equal(state?.visible, false);
    assert.equal(state?.frozen, true);
    useCadStore.getState().deleteSnapshot(snap.id);
    assert.equal(useCadStore.getState().snapshots.length, 0);
  });
});
