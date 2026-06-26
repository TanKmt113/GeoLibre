import type { GeoFeature } from "@survey/core";
import {
  DUCKDB_REGISTER_BATCH_SIZE,
  useDuckdbStore,
  useFeatureStore,
} from "@survey/core";
import type { DatabaseManager } from "./database-manager.js";

/** Canonical DuckDB table name for a survey layer. */
export function layerTableId(layerId: string): string {
  return `layer_${layerId.replace(/-/g, "_")}`;
}

/** Convert in-memory features to DuckDB attribute rows. */
export function featuresToTableRows(features: GeoFeature[]): Record<string, unknown>[] {
  return features.map((f) => {
    const row: Record<string, unknown> = {
      __feature_id: f.id,
      ...f.properties,
    };
    if (f.geometry?.type === "Point") {
      const [lon, lat] = f.geometry.coordinates;
      row.__lon = lon;
      row.__lat = lat;
    }
    return row;
  });
}

/** Register feature rows in DuckDB, batching large layers. */
export async function registerLayerRows(
  db: DatabaseManager,
  tableId: string,
  layerId: string,
  sourceFormat: string,
  features: GeoFeature[],
): Promise<void> {
  if (features.length === 0) return;

  const rows = featuresToTableRows(features);
  if (rows.length <= DUCKDB_REGISTER_BATCH_SIZE) {
    await db.registerTable({ tableId, layerId, sourceFormat, rows });
    return;
  }

  let first = true;
  for (let i = 0; i < rows.length; i += DUCKDB_REGISTER_BATCH_SIZE) {
    const batch = rows.slice(i, i + DUCKDB_REGISTER_BATCH_SIZE);
    if (first) {
      await db.registerTable({ tableId, layerId, sourceFormat, rows: batch });
      first = false;
    } else {
      await db.insertRows(tableId, batch);
    }
  }
}

/**
 * Ensure a DuckDB table exists for the layer — re-register from FeatureStore
 * when the in-memory DuckDB session lost tables (e.g. after page reload).
 */
export async function ensureLayerDuckdbTable(
  db: DatabaseManager,
  layerId: string,
  sourceFormat = "geojson",
): Promise<string | null> {
  const existing = useDuckdbStore.getState().getTableByLayer(layerId);
  if (existing) return existing.tableId;

  const featureCount = useFeatureStore.getState().getFeatureCount(layerId);
  if (featureCount === 0) return null;

  const features = useFeatureStore.getState().getFeaturePage(
    layerId,
    0,
    featureCount,
  );
  const tableId = layerTableId(layerId);
  await registerLayerRows(db, tableId, layerId, sourceFormat, features);
  return tableId;
}

export class ExportDataUnavailableError extends Error {
  constructor(message = "Layer data is not loaded in this session. Re-import the source file, then try again.") {
    super(message);
    this.name = "ExportDataUnavailableError";
  }
}
