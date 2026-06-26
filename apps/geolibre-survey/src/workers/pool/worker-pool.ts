import type { WorkerManager } from "@survey/workers";
import {
  DEFAULT_POOL_CONFIG,
  type WorkerPoolConfig,
} from "@survey/workers";

export const SURVEY_WORKER_POOL: WorkerPoolConfig = DEFAULT_POOL_CONFIG;

/** Apply shared worker pool limits and priority table to the app WorkerManager. */
export function configureWorkerPool(
  workers: WorkerManager,
  config: WorkerPoolConfig = SURVEY_WORKER_POOL,
): void {
  workers.setMaxConcurrent(config.maxConcurrent);
  workers.setPriorityTable(config.priorities);
}
