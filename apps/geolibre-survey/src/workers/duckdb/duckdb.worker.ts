/// <reference lib="webworker" />
import * as duckdb from "@duckdb/duckdb-wasm";
import type { ProcessingResponse } from "@survey/workers";

const MANUAL_BUNDLES: duckdb.DuckDBBundles = {
  mvp: {
    mainModule: new URL(
      "@duckdb/duckdb-wasm/dist/duckdb-mvp.wasm",
      import.meta.url,
    ).href,
    mainWorker: new URL(
      "@duckdb/duckdb-wasm/dist/duckdb-browser-mvp.worker.js",
      import.meta.url,
    ).href,
  },
  eh: {
    mainModule: new URL(
      "@duckdb/duckdb-wasm/dist/duckdb-eh.wasm",
      import.meta.url,
    ).href,
    mainWorker: new URL(
      "@duckdb/duckdb-wasm/dist/duckdb-browser-eh.worker.js",
      import.meta.url,
    ).href,
  },
};

let db: duckdb.AsyncDuckDB | null = null;
let initPromise: Promise<void> | null = null;

function post(msg: ProcessingResponse): void {
  self.postMessage(msg);
}

async function ensureDb(): Promise<duckdb.AsyncDuckDB> {
  if (db) return db;
  initPromise ??= (async () => {
    const bundle = await duckdb.selectBundle(MANUAL_BUNDLES);
    const worker = new Worker(bundle.mainWorker!, { type: "module" });
    const logger = new duckdb.ConsoleLogger(duckdb.LogLevel.WARNING);
    const instance = new duckdb.AsyncDuckDB(logger, worker);
    await instance.instantiate(bundle.mainModule, bundle.pthreadWorker);
    await instance.open({});
    db = instance;
  })();
  await initPromise;
  return db!;
}

function quoteId(name: string): string {
  return `"${name.replace(/"/g, '""')}"`;
}

async function runQuery(
  sql: string,
  params?: unknown[],
): Promise<Record<string, unknown>[]> {
  const database = await ensureDb();
  const conn = await database.connect();
  try {
    const result = await conn.query(sql, params);
    return result.toArray().map((row) => ({ ...row }));
  } finally {
    await conn.close();
  }
}

async function registerTable(
  tableId: string,
  rows: Record<string, unknown>[],
): Promise<{ columns: Array<{ name: string; sqlType: string; nullable: boolean }>; rowCount: number }> {
  const database = await ensureDb();
  const conn = await database.connect();
  const fileName = `${tableId}.json`;
  try {
    await database.registerFileText(fileName, JSON.stringify(rows));
    await conn.query(
      `CREATE OR REPLACE TABLE ${quoteId(tableId)} AS SELECT * FROM read_json_auto(${JSON.stringify(fileName)})`,
    );
    const describe = await runQuery(`DESCRIBE ${quoteId(tableId)}`);
    const count = await runQuery(`SELECT COUNT(*) AS cnt FROM ${quoteId(tableId)}`);
    const rowCount = Number(count[0]?.cnt ?? rows.length);
    return {
      columns: describe.map((r) => ({
        name: String(r.column_name),
        sqlType: String(r.column_type),
        nullable: true,
      })),
      rowCount,
    };
  } finally {
    await conn.close();
    try {
      await database.dropFiles([fileName]);
    } catch {
      /* ignore */
    }
  }
}

async function insertRows(
  tableId: string,
  rows: Record<string, unknown>[],
): Promise<{ rowCount: number }> {
  if (!rows.length) {
    const count = await runQuery(`SELECT COUNT(*) AS cnt FROM ${quoteId(tableId)}`);
    return { rowCount: Number(count[0]?.cnt ?? 0) };
  }

  const database = await ensureDb();
  const conn = await database.connect();
  const fileName = `${tableId}_batch_${Date.now()}.json`;
  try {
    await database.registerFileText(fileName, JSON.stringify(rows));
    await conn.query(
      `INSERT INTO ${quoteId(tableId)} SELECT * FROM read_json_auto(${JSON.stringify(fileName)})`,
    );
    const count = await runQuery(`SELECT COUNT(*) AS cnt FROM ${quoteId(tableId)}`);
    return { rowCount: Number(count[0]?.cnt ?? 0) };
  } finally {
    await conn.close();
    try {
      await database.dropFiles([fileName]);
    } catch {
      /* ignore */
    }
  }
}

self.onmessage = async (event: MessageEvent) => {
  const msg = event.data;
  const jobId = msg.jobId as string;

  if (msg.kind === "cancel") return;

  try {
    if (msg.kind === "duckdb-init") {
      await ensureDb();
      post({ kind: "complete", jobId, result: { ok: true } });
      return;
    }

    if (msg.kind === "duckdb-register") {
      post({ kind: "progress", jobId, percent: 10, stage: "register" });
      const result = await registerTable(msg.tableId, msg.rows);
      post({ kind: "complete", jobId, result });
      return;
    }

    if (msg.kind === "duckdb-insert") {
      post({ kind: "progress", jobId, percent: 50, stage: "insert" });
      const result = await insertRows(msg.tableId, msg.rows);
      post({ kind: "complete", jobId, result });
      return;
    }

    if (msg.kind === "duckdb-unregister") {
      await runQuery(`DROP TABLE IF EXISTS ${quoteId(msg.tableId)}`);
      post({ kind: "complete", jobId, result: { ok: true } });
      return;
    }

    if (msg.kind === "duckdb-query") {
      const rows = await runQuery(msg.sql, msg.params);
      post({ kind: "complete", jobId, result: { rows } });
      return;
    }
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    post({ kind: "error", jobId, code: "DUCKDB_ERROR", message });
  }
};
