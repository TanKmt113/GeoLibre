import type {
  ColumnSchema,
  QueryPageInput,
  QueryPageResult,
  QueryResult,
} from "@survey/core";
import type { WorkerManager } from "@survey/workers";
import { QueryHistory } from "./query-history.js";
import { ResultCache } from "./result-cache.js";

export class QueryService {
  private history = new QueryHistory();
  private cache = new ResultCache();

  constructor(private workers: WorkerManager) {}

  getHistory(): QueryHistory {
    return this.history;
  }

  async query<T = Record<string, unknown>>(
    sql: string,
    params?: unknown[],
  ): Promise<QueryResult<T>> {
    const cached = this.cache.get<QueryResult<T>>(sql, params);
    if (cached) return cached;

    const jobId = crypto.randomUUID();
    const start = performance.now();
    const result = (await this.workers.postProcessing("duckdb", {
      kind: "duckdb-query",
      jobId,
      sql,
      params,
    })) as { rows: T[] };

    const durationMs = performance.now() - start;
    const out: QueryResult<T> = { rows: result.rows, durationMs };
    this.history.push({ sql, params, durationMs, timestamp: Date.now() });
    this.cache.set(sql, params, out);
    return out;
  }

  async queryPage(input: QueryPageInput): Promise<QueryPageResult> {
    const cols = input.columns?.length
      ? input.columns.map((c) => quoteId(c)).join(", ")
      : "*";
    const where = input.where ? ` WHERE ${input.where}` : "";
    const order = input.orderBy ? ` ORDER BY ${input.orderBy}` : "";
    const sql = `SELECT ${cols} FROM ${quoteId(input.tableId)}${where}${order} LIMIT ${input.limit} OFFSET ${input.offset}`;
    const countSql = `SELECT COUNT(*) AS cnt FROM ${quoteId(input.tableId)}${where}`;

    const page = await this.query<Record<string, unknown>>(sql);
    const count = await this.query<{ cnt: number }>(countSql);
    const totalCount = Number(count.rows[0]?.cnt ?? 0);

    return {
      rows: page.rows,
      totalCount,
      durationMs: page.durationMs,
    };
  }

  async explain(sql: string): Promise<string> {
    const jobId = crypto.randomUUID();
    const result = (await this.workers.postProcessing("duckdb", {
      kind: "duckdb-query",
      jobId,
      sql: `EXPLAIN ${sql}`,
    })) as { rows: Record<string, unknown>[] };
    return JSON.stringify(result.rows);
  }
}

function quoteId(name: string): string {
  return `"${name.replace(/"/g, '""')}"`;
}
