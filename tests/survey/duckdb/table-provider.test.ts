import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isReadOnlySelectSql } from "@survey/duckdb";
import { TableProvider } from "@survey/duckdb";
import type { AttributeTableState } from "@survey/core";

describe("isReadOnlySelectSql", () => {
  it("allows SELECT and WITH queries", () => {
    assert.equal(isReadOnlySelectSql("SELECT * FROM t"), true);
    assert.equal(isReadOnlySelectSql("  with cte as (select 1) select * from cte"), true);
  });

  it("rejects mutating statements", () => {
    assert.equal(isReadOnlySelectSql("DROP TABLE t"), false);
    assert.equal(isReadOnlySelectSql("SELECT 1; DELETE FROM t"), false);
  });
});

describe("TableProvider.exportQuery", () => {
  const provider = new TableProvider({
    query: async () => ({ rows: [], durationMs: 0 }),
    queryPage: async () => ({ rows: [], totalCount: 0, durationMs: 0 }),
    explain: async () => "",
  } as never);

  provider.setColumns("stations", [
    { name: "elevation", sqlType: "DOUBLE", nullable: true },
    { name: "name", sqlType: "VARCHAR", nullable: true },
    { name: "__feature_id", sqlType: "VARCHAR", nullable: true },
  ]);

  it("builds safe filtered export SQL", () => {
    const state: AttributeTableState = {
      layerId: "layer-1",
      tableId: "stations",
      searchQuery: "",
      sortColumn: "name",
      sortDirection: "asc",
      filters: [{ column: "elevation", op: "gt", value: "100" }],
      visibleColumns: ["name", "elevation"],
      frozenColumns: [],
      pageSize: 100,
      scrollOffset: 0,
      openForLayer: () => {},
      close: () => {},
      setSearchQuery: () => {},
      setSort: () => {},
      setFilters: () => {},
      setVisibleColumns: () => {},
      setFrozenColumns: () => {},
      setScrollOffset: () => {},
    };

    const sql = provider.exportQuery(state);
    assert.match(sql, /FROM "stations"/);
    assert.match(sql, /"elevation" > '100'/);
    assert.match(sql, /ORDER BY "name" ASC/);
    assert.doesNotMatch(sql, /;/);
  });

  it("ignores unsafe filter columns", () => {
    const state: AttributeTableState = {
      layerId: "layer-1",
      tableId: "stations",
      searchQuery: "",
      sortColumn: null,
      sortDirection: "asc",
      filters: [{ column: "1; DROP TABLE stations", op: "eq", value: "x" }],
      visibleColumns: [],
      frozenColumns: [],
      pageSize: 100,
      scrollOffset: 0,
      openForLayer: () => {},
      close: () => {},
      setSearchQuery: () => {},
      setSort: () => {},
      setFilters: () => {},
      setVisibleColumns: () => {},
      setFrozenColumns: () => {},
      setScrollOffset: () => {},
    };

    const sql = provider.exportQuery(state);
    assert.doesNotMatch(sql, /DROP/);
  });
});
