import { create } from "zustand";
import type { TableRegistration } from "../types/processing.js";

export type DuckdbSessionStatus =
  | "idle"
  | "initializing"
  | "ready"
  | "error";

export interface DuckdbStoreState {
  sessionId: string | null;
  status: DuckdbSessionStatus;
  registeredTables: Map<string, TableRegistration>;
  memoryEstimateMb: number;
  setStatus: (status: DuckdbSessionStatus) => void;
  registerTable: (reg: TableRegistration) => void;
  unregisterTable: (tableId: string) => void;
  getTableByLayer: (layerId: string) => TableRegistration | undefined;
  reset: () => void;
}

export const useDuckdbStore = create<DuckdbStoreState>()((set, get) => ({
  sessionId: null,
  status: "idle",
  registeredTables: new Map(),
  memoryEstimateMb: 0,

  setStatus: (status) => set({ status }),

  registerTable: (reg) =>
    set((s) => {
      const registeredTables = new Map(s.registeredTables);
      registeredTables.set(reg.tableId, reg);
      return { registeredTables };
    }),

  unregisterTable: (tableId) =>
    set((s) => {
      const registeredTables = new Map(s.registeredTables);
      registeredTables.delete(tableId);
      return { registeredTables };
    }),

  getTableByLayer: (layerId) => {
    for (const reg of get().registeredTables.values()) {
      if (reg.layerId === layerId) return reg;
    }
    return undefined;
  },

  reset: () =>
    set({
      sessionId: null,
      status: "idle",
      registeredTables: new Map(),
      memoryEstimateMb: 0,
    }),
}));
