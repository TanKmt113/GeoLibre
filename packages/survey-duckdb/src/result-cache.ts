/** LRU cache for identical DuckDB page queries. */
export class ResultCache {
  private entries = new Map<
    string,
    { value: unknown; expiresAt: number }
  >();
  private maxSize = 32;
  private ttlMs = 30_000;

  private key(sql: string, params?: unknown[]): string {
    return `${sql}::${JSON.stringify(params ?? [])}`;
  }

  get<T>(sql: string, params?: unknown[]): T | undefined {
    const k = this.key(sql, params);
    const hit = this.entries.get(k);
    if (!hit) return undefined;
    if (Date.now() > hit.expiresAt) {
      this.entries.delete(k);
      return undefined;
    }
    return hit.value as T;
  }

  set(sql: string, params: unknown[] | undefined, value: unknown): void {
    const k = this.key(sql, params);
    if (this.entries.size >= this.maxSize) {
      const first = this.entries.keys().next().value;
      if (first) this.entries.delete(first);
    }
    this.entries.set(k, { value, expiresAt: Date.now() + this.ttlMs });
  }

  clear(): void {
    this.entries.clear();
  }
}
