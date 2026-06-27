import type { Layer } from "@deck.gl/core";
import type { DeckLayerContext, DeckLayerPlugin } from "../deck-layer-registry.js";

export interface Tile3DProbeResult {
  status: "stub";
  message: string;
}

const STUB_MESSAGE = "Full Cesium 3D Tiles runtime deferred to Phase 6";

/** Probe-only — no tile fetch in Phase 5. */
export async function probeTile3DRuntime(): Promise<Tile3DProbeResult> {
  return { status: "stub", message: STUB_MESSAGE };
}

/** Deck Tile3DLayer plugin stub — registers but never loads tiles. */
export function createTile3DStubDeckPlugin(): DeckLayerPlugin {
  return {
    id: "tile3d",
    label: "3D Tiles (Phase 6)",
    layerTypes: ["tile3d"],
    createLayer(_ctx: DeckLayerContext): Layer | null {
      return null;
    },
  };
}

/** load() returns stub error per phase6 contract. */
export async function loadTile3DStub(_url: string): Promise<never> {
  const probe = await probeTile3DRuntime();
  throw new Error(probe.message);
}
