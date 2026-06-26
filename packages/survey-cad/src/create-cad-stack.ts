import type { CommandBus, EventBus, SurveyEventMap } from "@survey/core";
import type { DatabaseManager } from "@survey/duckdb";
import type { CrsDetector, Proj4Transformer } from "@survey/coords";
import type { WorkerManager } from "@survey/workers";
import { CadImportEngine } from "./cad-import-engine.js";

export function createCadStack(
  workers: WorkerManager,
  bus: EventBus<SurveyEventMap>,
  extras: {
    commands: CommandBus;
    databaseManager?: DatabaseManager;
    crsDetector?: CrsDetector;
    transformer?: Proj4Transformer;
  },
) {
  const engine = new CadImportEngine({
    workers,
    bus,
    commands: extras.commands,
    databaseManager: extras.databaseManager,
    crsDetector: extras.crsDetector,
    transformer: extras.transformer,
  });
  return { engine };
}
