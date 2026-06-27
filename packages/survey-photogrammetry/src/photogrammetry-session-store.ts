import { create } from "zustand";

interface PhotogrammetrySessionState {
  selectedLayerId: string | null;
  selectedStationId: string | null;
  selectStation: (layerId: string, stationId: string) => void;
  clearSelection: () => void;
}

export const usePhotogrammetrySessionStore = create<PhotogrammetrySessionState>(
  (set) => ({
    selectedLayerId: null,
    selectedStationId: null,
    selectStation: (layerId, stationId) =>
      set({ selectedLayerId: layerId, selectedStationId: stationId }),
    clearSelection: () => set({ selectedLayerId: null, selectedStationId: null }),
  }),
);
