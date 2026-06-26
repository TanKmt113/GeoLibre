# Contract: DuckDB Engine

**Package**: `@survey/duckdb` | **Worker**: `apps/geolibre-survey/src/workers/duckdb/duckdb.worker.ts`

## DatabaseManager

```typescript
interface DatabaseManager {
  initialize(): Promise<void>;
  shutdown(): Promise<void>;
  isReady(): boolean;
  registerTable(input: RegisterTableInput): Promise<TableRegistration>;
  unregisterTable(tableId: string): Promise<void>;
  getTable(tableId: string): TableRegistration | undefined;
}
```

## QueryService

```typescript
interface QueryService {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<QueryResult<T>>;
  queryPage(input: QueryPageInput): Promise<QueryPageResult>;
  explain(sql: string): Promise<string>;
}

interface QueryPageInput {
  tableId: string;
  where?: string;        // validated fragment only
  orderBy?: string;      // whitelisted column + ASC/DESC
  limit: number;
  offset: number;
  columns?: string[];    // projection
}

interface QueryPageResult {
  rows: Record<string, unknown>[];
  totalCount: number;
  durationMs: number;
}
```

## TableProvider

Bridge for attribute table UI — builds safe SQL from `AttributeTableState`.

```typescript
interface TableProvider {
  getPage(state: AttributeTableState): Promise<QueryPageResult>;
  getColumns(tableId: string): Promise<ColumnSchema[]>;
  exportQuery(state: AttributeTableState): string; // for export scope
}
```

## QueryHistory & ResultCache

- **QueryHistory**: ring buffer (max 50) of `{ sql, params, durationMs, timestamp }`
- **ResultCache**: LRU keyed by `hash(sql+params)` for identical page requests (TTL 30s)

## Worker messages

See [processing-worker-protocol.md](./processing-worker-protocol.md) — `duckdb-init`, `duckdb-query`, `duckdb-register`, `duckdb-progress`.

## Security

- UI never passes raw user SQL in production mode.
- Developer console may run read-only `SELECT` when `developerMode` enabled.
- `where`/`orderBy` builders whitelist column names from `ColumnSchema`.

## Events (EventBus)

- `duckdb.ready`
- `duckdb.tableRegistered` `{ tableId, layerId, rowCount }`
- `duckdb.queryComplete` `{ jobId, durationMs }`
- `duckdb.error` `{ message }`
