import { useAttributeStore } from "@survey/core";

interface ColumnSettingsProps {
  columns: string[];
}

export function ColumnSettings({ columns }: ColumnSettingsProps) {
  const visibleColumns = useAttributeStore((s) => s.visibleColumns);
  const frozenColumns = useAttributeStore((s) => s.frozenColumns);
  const setVisibleColumns = useAttributeStore((s) => s.setVisibleColumns);
  const setFrozenColumns = useAttributeStore((s) => s.setFrozenColumns);

  if (!columns.length) return null;

  const toggleColumn = (col: string) => {
    const next = visibleColumns.includes(col)
      ? visibleColumns.filter((c) => c !== col)
      : [...visibleColumns, col];
    setVisibleColumns(next.length ? next : columns);
  };

  const toggleFreeze = (col: string) => {
    const next = frozenColumns.includes(col)
      ? frozenColumns.filter((c) => c !== col)
      : [...frozenColumns, col];
    setFrozenColumns(next);
  };

  return (
    <div
      className="flex flex-wrap gap-2 border-b px-2 py-1 text-xs"
      data-testid="column-settings"
    >
      {columns.map((col) => {
        const visible = visibleColumns.length === 0 || visibleColumns.includes(col);
        const frozen = frozenColumns.includes(col);
        return (
          <label key={col} className="inline-flex items-center gap-1">
            <input
              type="checkbox"
              checked={visible}
              onChange={() => toggleColumn(col)}
            />
            <span>{col}</span>
            <button
              type="button"
              className={frozen ? "font-bold" : ""}
              onClick={() => toggleFreeze(col)}
              title="Freeze column"
            >
              ❄
            </button>
          </label>
        );
      })}
    </div>
  );
}
