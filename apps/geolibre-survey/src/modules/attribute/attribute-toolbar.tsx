import { Button } from "@survey/ui";
import { useTranslation } from "react-i18next";
import { useAttributeStore } from "@survey/core";

export function AttributeToolbar() {
  const { t } = useTranslation();
  const searchQuery = useAttributeStore((s) => s.searchQuery);
  const setSearchQuery = useAttributeStore((s) => s.setSearchQuery);
  const sortColumn = useAttributeStore((s) => s.sortColumn);
  const setSort = useAttributeStore((s) => s.setSort);
  const close = useAttributeStore((s) => s.close);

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
          setSort(e.target.value || null, useAttributeStore.getState().sortDirection)
        }
      >
        <option value="">{t("attribute.sortNone", "No sort")}</option>
      </select>
      <Button size="sm" onClick={close}>
        {t("common.cancel")}
      </Button>
    </div>
  );
}
