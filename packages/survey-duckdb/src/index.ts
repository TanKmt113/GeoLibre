import type { WorkerManager } from "@survey/workers";
import { DatabaseManager } from "./database-manager.js";
import { QueryService } from "./query-service.js";
import { TableProvider } from "./table-provider.js";

export { DatabaseManager } from "./database-manager.js";
export { QueryService } from "./query-service.js";
export { TableProvider, isAllowedColumn } from "./table-provider.js";
export { isReadOnlySelectSql } from "./sql-guard.js";
export { QueryHistory } from "./query-history.js";
export { ResultCache } from "./result-cache.js";
export {
  layerTableId,
  featuresToTableRows,
  registerLayerRows,
  ensureLayerDuckdbTable,
  ExportDataUnavailableError,
} from "./layer-table.js";

export function createDuckdbStack(
  workers: WorkerManager,
  bus?: import("@survey/core").EventBus<import("@survey/core").SurveyEventMap>,
) {
  const query = new QueryService(workers);
  const table = new TableProvider(query);
  const db = new DatabaseManager(workers, bus);
  return { db, query, table };
}
