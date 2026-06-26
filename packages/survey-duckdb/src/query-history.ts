export interface QueryHistoryEntry {
  sql: string;
  params?: unknown[];
  durationMs: number;
  timestamp: number;
}

/** Ring buffer of recent DuckDB queries for devtools. */
export class QueryHistory {
  private entries: QueryHistoryEntry[] = [];
  private max = 50;

  push(entry: QueryHistoryEntry): void {
    this.entries.push(entry);
    if (this.entries.length > this.max) {
      this.entries.shift();
    }
  }

  list(): QueryHistoryEntry[] {
    return [...this.entries];
  }

  clear(): void {
    this.entries = [];
  }
}
