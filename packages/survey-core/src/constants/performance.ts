/** Max point/vector features pushed to MapLibre GeoJSON in one source. */
export const MAP_FEATURE_SYNC_CAP = 25_000;

/** Feature count above which selection highlight skips full-layer iteration. */
export const MAP_HIGHLIGHT_SPARSE_THRESHOLD = 5_000;

/** DuckDB row batches sent from the main thread to the worker. */
export const DUCKDB_REGISTER_BATCH_SIZE = 5_000;
