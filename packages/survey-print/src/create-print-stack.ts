import type { EventBus, LayerNode, SurveyEventMap } from "@survey/core";
import { PrintEngine, type PrintEngineDeps } from "./print-layout.js";
import type { PrintLayout } from "./types.js";

export function createPrintStack(
  bus: EventBus<SurveyEventMap>,
  deps: Omit<PrintEngineDeps, "bus"> & {
    getLayouts: () => PrintLayout[];
    setLayouts: (layouts: PrintLayout[]) => void;
    getLayers?: () => LayerNode[];
  },
) {
  const engine = new PrintEngine({ ...deps, bus });
  return { engine };
}
