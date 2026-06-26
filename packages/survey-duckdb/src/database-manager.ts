import type {
  EventBus,
  RegisterTableInput,
  SurveyEventMap,
  TableRegistration,
} from "@survey/core";
import { useDuckdbStore } from "@survey/core";
import type { WorkerManager } from "@survey/workers";
import type { ColumnSchema } from "@survey/core";

export class DatabaseManager {
  private tables = new Map<string, TableRegistration>();
  private ready = false;

  constructor(
    private workers: WorkerManager,
    private bus?: EventBus<SurveyEventMap>,
  ) {}

  async initialize(): Promise<void> {
    if (this.ready) return;
    useDuckdbStore.getState().setStatus("initializing");
    const jobId = crypto.randomUUID();
    await this.workers.postProcessing("duckdb", {
      kind: "duckdb-init",
      jobId,
    });
    this.ready = true;
    useDuckdbStore.getState().setStatus("ready");
    this.bus?.publish("duckdb.ready", {});
  }

  async shutdown(): Promise<void> {
    this.tables.clear();
    this.ready = false;
    useDuckdbStore.getState().reset();
  }

  isReady(): boolean {
    return this.ready;
  }

  async registerTable(input: RegisterTableInput): Promise<TableRegistration> {
    await this.initialize();
    const jobId = crypto.randomUUID();
    const result = (await this.workers.postProcessing("duckdb", {
      kind: "duckdb-register",
      jobId,
      tableId: input.tableId,
      sourceFormat: input.sourceFormat,
      rows: input.rows,
    })) as { columns: ColumnSchema[]; rowCount: number };

    const reg: TableRegistration = {
      tableId: input.tableId,
      layerId: input.layerId,
      sourceFormat: input.sourceFormat,
      rowCount: result.rowCount,
      columns: result.columns,
      registeredAt: Date.now(),
    };
    this.tables.set(reg.tableId, reg);
    useDuckdbStore.getState().registerTable(reg);
    this.bus?.publish("duckdb.tableRegistered", {
      tableId: reg.tableId,
      layerId: reg.layerId,
      rowCount: reg.rowCount,
    });
    return reg;
  }

  async insertRows(
    tableId: string,
    rows: Record<string, unknown>[],
  ): Promise<void> {
    await this.initialize();
    const jobId = crypto.randomUUID();
    const result = (await this.workers.postProcessing("duckdb", {
      kind: "duckdb-insert",
      jobId,
      tableId,
      rows,
    })) as { rowCount: number };

    const existing = this.tables.get(tableId);
    if (existing) {
      const updated = { ...existing, rowCount: result.rowCount };
      this.tables.set(tableId, updated);
      useDuckdbStore.getState().registerTable(updated);
    }
  }

  async unregisterTable(tableId: string): Promise<void> {
    const jobId = crypto.randomUUID();
    await this.workers.postProcessing("duckdb", {
      kind: "duckdb-unregister",
      jobId,
      tableId,
    });
    this.tables.delete(tableId);
    useDuckdbStore.getState().unregisterTable(tableId);
  }

  getTable(tableId: string): TableRegistration | undefined {
    return this.tables.get(tableId);
  }
}
