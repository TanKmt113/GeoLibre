import { ColumnSettings } from "@/modules/attribute/column-settings";
import { AttributeToolbar } from "@/modules/attribute/attribute-toolbar";
import { useSurveyServices } from "@/core/providers";
import {
  useAttributeStore,
  useDuckdbStore,
  useProjectStore,
  useSelectionStore,
} from "@survey/core";
import { ensureLayerDuckdbTable } from "@survey/duckdb";
import { useVirtualizer } from "@tanstack/react-virtual";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const ROW_HEIGHT = 28;

export function AttributeTable() {
  const layerId = useAttributeStore((s) => s.layerId);
  const tableId = useAttributeStore((s) => s.tableId);
  const pageSize = useAttributeStore((s) => s.pageSize);
  const scrollOffset = useAttributeStore((s) => s.scrollOffset);
  const visibleColumns = useAttributeStore((s) => s.visibleColumns);
  const selectFeatures = useSelectionStore((s) => s.selectFeatures);
  const setActiveLayer = useSelectionStore((s) => s.setActiveLayer);
  const flash = useSelectionStore((s) => s.flashFeature);
  const selectedIds = useSelectionStore((s) => s.selectedFeatureIds);
  const { duckdb, export: exportEngine } = useSurveyServices();

  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const reg = useDuckdbStore((s) =>
    tableId ? s.registeredTables.get(tableId) : undefined,
  );

  const searchQuery = useAttributeStore((s) => s.searchQuery);
  const sortColumn = useAttributeStore((s) => s.sortColumn);
  const sortDirection = useAttributeStore((s) => s.sortDirection);
  const filters = useAttributeStore((s) => s.filters);

  const loadPage = useCallback(async () => {
    if (!layerId || !tableId) return;
    setLoading(true);
    try {
      const layer = useProjectStore.getState().layers.find((l) => l.id === layerId);
      const sourceFormat =
        (layer?.metadata?.source as { formatId?: string } | undefined)?.formatId ??
        "geojson";
      await ensureLayerDuckdbTable(duckdb.db, layerId, sourceFormat);

      const state = useAttributeStore.getState();
      const page = await duckdb.table.getPage(state);
      setRows(page.rows);
      setTotalCount(page.totalCount);
      if (reg?.columns.length) {
        duckdb.table.setColumns(tableId, reg.columns);
      }
      if (state.visibleColumns.length === 0 && page.rows[0]) {
        const cols = Object.keys(page.rows[0]).filter((k) => k !== "__feature_id");
        if (cols.length > 0) {
          useAttributeStore.getState().setVisibleColumns(cols);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [duckdb.db, duckdb.table, layerId, tableId, reg?.columns, searchQuery, sortColumn, sortDirection, filters, scrollOffset, pageSize]);

  useEffect(() => {
    void loadPage();
  }, [loadPage]);

  const columns = useMemo(() => {
    if (visibleColumns.length) return visibleColumns;
    const sample = rows[0] ?? {};
    return Object.keys(sample).filter((k) => k !== "__feature_id");
  }, [rows, visibleColumns]);

  const parentRef = useRef<HTMLDivElement>(null);
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => ROW_HEIGHT,
  });

  useEffect(() => {
    if (layerId) setActiveLayer(layerId);
  }, [layerId, setActiveLayer]);

  if (!layerId) return null;

  const onRowClick = (row: Record<string, unknown>) => {
    const id = String(row.__feature_id ?? "");
    if (!id) return;
    selectFeatures([id]);
    flash(id);
  };

  const handleExportFiltered = async () => {
    if (!layerId) return;
    const layer = useProjectStore.getState().layers.find((l) => l.id === layerId);
    const sourceFormat =
      (layer?.metadata?.source as { formatId?: string } | undefined)?.formatId ??
      "geojson";
    await ensureLayerDuckdbTable(duckdb.db, layerId, sourceFormat);
    const sql = duckdb.table.exportQuery(useAttributeStore.getState());
    if (!sql) return;
    try {
      await exportEngine.exportFiltered(layerId, sql, "csv");
    } catch {
      /* toast from engine events in future US9 */
    }
  };

  return (
    <div
      className="flex h-48 flex-col border-t border-[var(--survey-border)] bg-[var(--survey-panel)]"
      data-testid="attribute-table"
    >
      <AttributeToolbar onExportFiltered={() => void handleExportFiltered()} />
      <ColumnSettings columns={columns} />
      {loading ? (
        <div className="p-2 text-xs text-[var(--survey-muted)]">Loading…</div>
      ) : null}
      <div ref={parentRef} className="min-h-0 flex-1 overflow-auto">
        <table className="w-full text-xs">
          <thead className="sticky top-0 bg-[var(--survey-panel-header)]">
            <tr>
              {columns.map((col) => (
                <th key={col} className="px-2 py-1 text-left">
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody style={{ height: `${virtualizer.getTotalSize()}px`, position: "relative" }}>
            {virtualizer.getVirtualItems().map((vRow) => {
              const row = rows[vRow.index]!;
              const featureId = String(row.__feature_id ?? vRow.index);
              const selected = selectedIds.includes(featureId);
              return (
                <tr
                  key={`${featureId}-${vRow.index}`}
                  className={selected ? "bg-blue-100 dark:bg-blue-900/30" : ""}
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    height: `${vRow.size}px`,
                    transform: `translateY(${vRow.start}px)`,
                  }}
                  onClick={() => onRowClick(row)}
                  data-testid="attribute-row"
                >
                  {columns.map((col) => (
                    <td key={col} className="px-2 py-1">
                      {String(row[col] ?? "")}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="border-t px-2 py-1 text-xs text-[var(--survey-muted)]">
        {totalCount.toLocaleString()} rows
      </div>
    </div>
  );
}
