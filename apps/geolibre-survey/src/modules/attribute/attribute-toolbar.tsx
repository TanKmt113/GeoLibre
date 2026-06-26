import { Button } from "@survey/ui";
import { useTranslation } from "react-i18next";
import { useAttributeStore } from "@survey/core";

interface AttributeToolbarProps {
  onExportFiltered?: () => void;
}

export function AttributeToolbar({ onExportFiltered }: AttributeToolbarProps) {
  const { t } = useTranslation();
  const searchQuery = useAttributeStore((s) => s.searchQuery);
  const setSearchQuery = useAttributeStore((s) => s.setSearchQuery);
  const sortColumn = useAttributeStore((s) => s.sortColumn);
  const sortDirection = useAttributeStore((s) => s.sortDirection);
  const setSort = useAttributeStore((s) => s.setSort);
  const filters = useAttributeStore((s) => s.filters);
  const setFilters = useAttributeStore((s) => s.setFilters);
  const close = useAttributeStore((s) => s.close);

  const addNumericFilter = () => {
    const column = sortColumn ?? "elevation";
    setFilters([
      ...filters,
      { column, op: "gt", value: "100" },
    ]);
  };

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-[var(--survey-border)] p-2">
      <input
        type="search"
        className="flex-1 rounded border px-2 py-1 text-sm"
        placeholder={t("attribute.search", "Search attributes…")}
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        data-testid="attribute-search"
      />
      <select
        className="rounded border px-2 py-1 text-sm"
        value={sortColumn ?? ""}
        onChange={(e) =>
          setSort(e.target.value || null, sortDirection)
        }
        data-testid="attribute-sort-column"
      >
        <option value="">{t("attribute.sortNone", "No sort")}</option>
        <option value="elevation">elevation</option>
        <option value="name">name</option>
      </select>
      <select
        className="rounded border px-2 py-1 text-sm"
        value={sortDirection}
        onChange={(e) =>
          setSort(sortColumn, e.target.value as "asc" | "desc")
        }
        data-testid="attribute-sort-direction"
      >
        <option value="asc">ASC</option>
        <option value="desc">DESC</option>
      </select>
      <Button size="sm" variant="secondary" onClick={addNumericFilter} data-testid="attribute-filter-add">
        {t("attribute.filterGt", "Filter > 100")}
      </Button>
      <Button
        size="sm"
        variant="secondary"
        onClick={() => onExportFiltered?.()}
        data-testid="attribute-export-filtered"
      >
        {t("attribute.exportFiltered", "Export filtered")}
      </Button>
      <Button size="sm" onClick={close}>
        {t("common.cancel")}
      </Button>
    </div>
  );
}
