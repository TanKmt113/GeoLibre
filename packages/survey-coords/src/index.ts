import type { EventBus, SurveyEventMap } from "@survey/core";
import type { WorkerManager } from "@survey/workers";
import vn2000Zones from "../data/vn2000-zones.json";
import { CrsDetector } from "./crs-detector.js";
import { CoordinateEngine } from "./coordinate-engine.js";
import { Proj4Transformer } from "./coordinate-transformer.js";
import { ProjectionRegistry } from "./projection-registry.js";
import type { ProjectionDefinition } from "./types.js";

export { CrsDetector } from "./crs-detector.js";
export type { FileCrsMeta } from "./crs-detector.js";
export { extractPointsFromFeatures, extractPointsFromRows } from "./point-extract.js";
export type { PointCoord } from "./point-extract.js";
export { Proj4Transformer } from "./coordinate-transformer.js";
export { ProjectionRegistry } from "./projection-registry.js";
export * from "./types.js";

export function createCoordsStack(
  workers: WorkerManager,
  bus?: EventBus<SurveyEventMap>,
) {
  const registry = new ProjectionRegistry();
  registry.loadFromJson(vn2000Zones as ProjectionDefinition[]);
  const transformer = new Proj4Transformer(registry);
  const detector = new CrsDetector(registry, bus);
  const engine = new CoordinateEngine(registry, transformer, workers, bus);
  return { registry, transformer, detector, engine };
}
