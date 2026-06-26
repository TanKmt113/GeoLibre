import { AttributeToolbar } from "@/modules/attribute/attribute-toolbar";
import {
  useAttributeStore,
  useFeatureStore,
  useSelectionStore,
  type GeoFeature,
} from "@survey/core";
import { useVirtualizer } from "@tanstack/react-virtual";
import { useEffect, useMemo, useRef } from "react";

const ROW_HEIGHT = 28;

function filterFeatures(
  features: GeoFeature[],
  query: string,
  sortColumn: string | null,
  direction: "asc" | "desc",
): GeoFeature[] {
  let rows = features;
  if (query) {
    const q = query.toLowerCase();
    rows = rows.filter((f) =>
      Object.values(f.properties).some((v) =>
        String(v).toLowerCase().includes(q),
      ),
    );
  }
  if (sortColumn) {
    rows = [...rows].sort((a, b) => {
      const av = String(a.properties[sortColumn] ?? "");
      const bv = String(b.properties[sortColumn] ?? "");
      return direction === "asc" ? av.localeCompare(bv) : bv.localeCompare(av);
    });
  }
  return rows;
}

export function AttributeTable() {
  const layerId = useAttributeStore((s) => s.layerId);
  const searchQuery = useAttributeStore((s) => s.searchQuery);
  const sortColumn = useAttributeStore((s) => s.sortColumn);
  const sortDirection = useAttributeStore((s) => s.sortDirection);
  const selectFeatures = useSelectionStore((s) => s.selectFeatures);
  const setActiveLayer = useSelectionStore((s) => s.setActiveLayer);
  const flash = useSelectionStore((s) => s.flashFeature);
  const selectedIds = useSelectionStore((s) => s.selectedFeatureIds);
  const revision = useFeatureStore((s) =>
    layerId ? (s.layers.get(layerId)?.revision ?? 0) : 0,
  );
  const updateFeatureProperty = useFeatureStore((s) => s.updateFeatureProperty);

  const rawFeatures = useMemo(() => {
    if (!layerId) return [];
    return useFeatureStore.getState().getFeaturePage(layerId, 0, 100_000);
  }, [layerId, revision]);

  const features = useMemo(
    () => filterFeatures(rawFeatures, searchQuery, sortColumn, sortDirection),
    [rawFeatures, searchQuery, sortColumn, sortDirection],
  );

  const columns = useMemo(() => {
    const sample = features[0]?.properties ?? {};
    return Object.keys(sample);
  }, [features]);

  const parentRef = useRef<HTMLDivElement>(null);
  const virtualizer = useVirtualizer({
    count: features.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => ROW_HEIGHT,
  });

  useEffect(() => {
    if (layerId) setActiveLayer(layerId);
  }, [layerId, setActiveLayer]);

  if (!layerId) return null;

  const onRowClick = (f: GeoFeature) => {
    selectFeatures([f.id]);
    flash(f.id);
  };

  return (
    <div
      className="flex h-48 flex-col border-t border-[var(--survey-border)] bg-[var(--survey-panel)]"
      data-testid="attribute-table"
    >
      <AttributeToolbar />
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
              const f = features[vRow.index]!;
              const selected = selectedIds.includes(f.id);
              return (
                <tr
                  key={f.id}
                  className={selected ? "bg-blue-100 dark:bg-blue-900/30" : ""}
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    height: `${vRow.size}px`,
                    transform: `translateY(${vRow.start}px)`,
                  }}
                  onClick={() => onRowClick(f)}
                  data-testid="attribute-row"
                >
                  {columns.map((col) => (
                    <td key={col} className="px-2 py-1">
                      <input
                        className="w-full bg-transparent"
                        value={String(f.properties[col] ?? "")}
                        onChange={(e) =>
                          updateFeatureProperty(layerId, f.id, col, e.target.value)
                        }
                        onClick={(e) => e.stopPropagation()}
                      />
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
