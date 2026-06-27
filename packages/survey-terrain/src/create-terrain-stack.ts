import type { createEventBus } from "@survey/core";
import { TerrainEngine } from "./terrain-engine.js";

export function createTerrainStack(bus: ReturnType<typeof createEventBus>) {
  const engine = new TerrainEngine({ bus });
  return { engine };
}
