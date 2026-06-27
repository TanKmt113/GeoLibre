import type { createEventBus } from "@survey/core";
import { LidarEngine } from "./lidar-engine.js";

export function createLidarStack(bus: ReturnType<typeof createEventBus>) {
  const engine = new LidarEngine({ bus });
  return { engine };
}
