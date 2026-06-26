import { create } from "zustand";

export interface AttributeFilter {
  column: string;
  op: "contains" | "eq";
  value: string;
}

export interface AttributeTableState {
  layerId: string | null;
  searchQuery: string;
  sortColumn: string | null;
  sortDirection: "asc" | "desc";
  filters: AttributeFilter[];
  pageSize: number;
  scrollOffset: number;
  openForLayer: (layerId: string) => void;
  close: () => void;
  setSearchQuery: (q: string) => void;
  setSort: (column: string | null, direction: "asc" | "desc") => void;
  setFilters: (filters: AttributeFilter[]) => void;
  setScrollOffset: (offset: number) => void;
}

export const useAttributeStore = create<AttributeTableState>()((set) => ({
  layerId: null,
  searchQuery: "",
  sortColumn: null,
  sortDirection: "asc",
  filters: [],
  pageSize: 100,
  scrollOffset: 0,

  openForLayer: (layerId) =>
    set({
      layerId,
      searchQuery: "",
      sortColumn: null,
      sortDirection: "asc",
      filters: [],
      scrollOffset: 0,
    }),
  close: () => set({ layerId: null }),
  setSearchQuery: (searchQuery) => set({ searchQuery, scrollOffset: 0 }),
  setSort: (sortColumn, sortDirection) => set({ sortColumn, sortDirection }),
  setFilters: (filters) => set({ filters, scrollOffset: 0 }),
  setScrollOffset: (scrollOffset) => set({ scrollOffset }),
}));
