import type { createEventBus } from "@survey/core";
import { CacheManager } from "@survey/cache";
import { TileScheduler } from "@survey/tiles";
import { RasterEngine } from "./raster-engine.js";

export function createRasterStack(bus: ReturnType<typeof createEventBus>, cacheBudgetMb = 256) {
  const cache = new CacheManager(cacheBudgetMb * 1024 * 1024);
  const scheduler = new TileScheduler();
  const engine = new RasterEngine({ bus, cache, scheduler });
  return { engine, cache, scheduler };
}
