import { create } from "zustand";

export interface AttributeFilter {
  column: string;
  op: "contains" | "eq" | "gt" | "lt";
  value: string;
}

export interface AttributeTableState {
  layerId: string | null;
  tableId: string | null;
  searchQuery: string;
  sortColumn: string | null;
  sortDirection: "asc" | "desc";
  filters: AttributeFilter[];
  visibleColumns: string[];
  frozenColumns: string[];
  pageSize: number;
  scrollOffset: number;
  openForLayer: (layerId: string, tableId?: string) => void;
  close: () => void;
  setSearchQuery: (q: string) => void;
  setSort: (column: string | null, direction: "asc" | "desc") => void;
  setFilters: (filters: AttributeFilter[]) => void;
  setVisibleColumns: (columns: string[]) => void;
  setFrozenColumns: (columns: string[]) => void;
  setScrollOffset: (offset: number) => void;
}

export const useAttributeStore = create<AttributeTableState>()((set) => ({
  layerId: null,
  tableId: null,
  searchQuery: "",
  sortColumn: null,
  sortDirection: "asc",
  filters: [],
  visibleColumns: [],
  frozenColumns: [],
  pageSize: 100,
  scrollOffset: 0,

  openForLayer: (layerId, tableId) =>
    set({
      layerId,
      tableId: tableId ?? `layer_${layerId.replace(/-/g, "_")}`,
      searchQuery: "",
      sortColumn: null,
      sortDirection: "asc",
      filters: [],
      visibleColumns: [],
      frozenColumns: [],
      scrollOffset: 0,
    }),
  close: () => set({ layerId: null, tableId: null }),
  setSearchQuery: (searchQuery) => set({ searchQuery, scrollOffset: 0 }),
  setSort: (sortColumn, sortDirection) => set({ sortColumn, sortDirection }),
  setFilters: (filters) => set({ filters, scrollOffset: 0 }),
  setVisibleColumns: (visibleColumns) => set({ visibleColumns }),
  setFrozenColumns: (frozenColumns) => set({ frozenColumns }),
  setScrollOffset: (scrollOffset) => set({ scrollOffset }),
}));
