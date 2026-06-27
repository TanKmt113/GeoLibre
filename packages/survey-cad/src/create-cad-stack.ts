import type { CommandBus, EventBus, SurveyEventMap } from "@survey/core";
import type { DatabaseManager } from "@survey/duckdb";
import type { CrsDetector, Proj4Transformer } from "@survey/coords";
import type { WorkerManager } from "@survey/workers";
import { CadImportEngine } from "./cad-import-engine.js";
import { createDefaultDwgRegistry } from "./dwg/create-registry.js";

export function createCadStack(
  workers: WorkerManager,
  bus: EventBus<SurveyEventMap>,
  extras: {
    commands: CommandBus;
    databaseManager?: DatabaseManager;
    crsDetector?: CrsDetector;
    transformer?: Proj4Transformer;
    dwgRegistry?: ReturnType<typeof createDefaultDwgRegistry>;
  },
) {
  const dwgRegistry = extras.dwgRegistry ?? createDefaultDwgRegistry();
  const engine = new CadImportEngine({
    workers,
    bus,
    commands: extras.commands,
    databaseManager: extras.databaseManager,
    crsDetector: extras.crsDetector,
    transformer: extras.transformer,
    dwgRegistry,
  });
  return { engine, dwgRegistry };
}
