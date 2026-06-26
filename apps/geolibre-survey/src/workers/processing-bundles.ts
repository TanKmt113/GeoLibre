/** Worker URL bundles for Phase 3 processing engines. */
export const PROCESSING_WORKER_URLS = {
  duckdb: new URL("./duckdb/duckdb.worker.ts", import.meta.url).href,
  transform: new URL("./coords/transform.worker.ts", import.meta.url).href,
  geometry: new URL("./geometry/geometry.worker.ts", import.meta.url).href,
  export: new URL("./export/export.worker.ts", import.meta.url).href,
  validate: new URL("./validate/validate.worker.ts", import.meta.url).href,
} as const;
