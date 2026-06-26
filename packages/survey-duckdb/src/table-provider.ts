import type {
  AttributeFilter,
  AttributeTableState,
  ColumnSchema,
  QueryPageResult,
} from "@survey/core";
import type { QueryService } from "./query-service.js";

const SAFE_ID = /^[a-zA-Z_][a-zA-Z0-9_]*$/;

/** Builds safe SQL from attribute table UI state. */
export class TableProvider {
  private columnWhitelist = new Map<string, Set<string>>();

  constructor(private queryService: QueryService) {}

  setColumns(tableId: string, columns: ColumnSchema[]): void {
    this.columnWhitelist.set(
      tableId,
      new Set(columns.map((c) => c.name)),
    );
  }

  async getPage(state: AttributeTableState): Promise<QueryPageResult> {
    if (!state.tableId) {
      return { rows: [], totalCount: 0, durationMs: 0 };
    }
    const where = buildWhere(state, this.columnWhitelist.get(state.tableId));
    const orderBy = buildOrderBy(
      state.sortColumn,
      state.sortDirection,
      this.columnWhitelist.get(state.tableId),
    );
    const columns =
      state.visibleColumns.length > 0 ? state.visibleColumns : undefined;

    return this.queryService.queryPage({
      tableId: state.tableId,
      where,
      orderBy,
      limit: state.pageSize,
      offset: state.scrollOffset,
      columns,
    });
  }

  async getColumns(tableId: string): Promise<ColumnSchema[]> {
    const result = await this.queryService.query<{ column_name: string; column_type: string }>(
      `DESCRIBE ${quoteId(tableId)}`,
    );
    return result.rows.map((r) => ({
      name: String(r.column_name),
      sqlType: String(r.column_type),
      nullable: true,
    }));
  }

  exportQuery(state: AttributeTableState): string {
    if (!state.tableId) return "";
    const where = buildWhere(state, this.columnWhitelist.get(state.tableId));
    const orderBy = buildOrderBy(
      state.sortColumn,
      state.sortDirection,
      this.columnWhitelist.get(state.tableId),
    );
    return `SELECT * FROM ${quoteId(state.tableId)}${where ? ` WHERE ${where}` : ""}${orderBy ? ` ORDER BY ${orderBy}` : ""}`;
  }
}

function quoteId(name: string): string {
  return `"${name.replace(/"/g, '""')}"`;
}

function quoteLiteral(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

function isAllowedColumn(
  column: string,
  whitelist?: Set<string>,
): boolean {
  if (!SAFE_ID.test(column)) return false;
  if (whitelist && !whitelist.has(column)) return false;
  return true;
}

function buildWhere(
  state: AttributeTableState,
  whitelist?: Set<string>,
): string | undefined {
  const parts: string[] = [];

  if (state.searchQuery) {
    const cols = state.visibleColumns.length
      ? state.visibleColumns
      : [...(whitelist ?? [])];
    const searchParts = cols
      .filter((c) => isAllowedColumn(c, whitelist))
      .map(
        (c) =>
          `CAST(${quoteId(c)} AS VARCHAR) ILIKE ${quoteLiteral(`%${state.searchQuery}%`)}`,
      );
    if (searchParts.length) parts.push(`(${searchParts.join(" OR ")})`);
  }

  for (const f of state.filters) {
    if (!isAllowedColumn(f.column, whitelist)) continue;
    const col = quoteId(f.column);
    if (f.op === "contains") {
      parts.push(`CAST(${col} AS VARCHAR) ILIKE ${quoteLiteral(`%${f.value}%`)}`);
    } else if (f.op === "eq") {
      parts.push(`${col} = ${quoteLiteral(f.value)}`);
    } else if (f.op === "gt") {
      parts.push(`${col} > ${quoteLiteral(f.value)}`);
    } else if (f.op === "lt") {
      parts.push(`${col} < ${quoteLiteral(f.value)}`);
    }
  }

  return parts.length ? parts.join(" AND ") : undefined;
}

function buildOrderBy(
  column: string | null,
  direction: "asc" | "desc",
  whitelist?: Set<string>,
): string | undefined {
  if (!column || !isAllowedColumn(column, whitelist)) return undefined;
  return `${quoteId(column)} ${direction.toUpperCase()}`;
}

export { isAllowedColumn };
