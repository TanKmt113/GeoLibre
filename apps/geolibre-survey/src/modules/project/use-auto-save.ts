import { useEffect, useRef } from "react";
import { useProjectStore } from "@survey/core";
import { useProjectActions } from "./use-project-actions";

/** Debounced auto-save when project settings enable it. */
export function useAutoSave(): void {
  const settings = useProjectStore((s) => s.settings);
  const { saveProject } = useProjectActions();
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (!settings.autoSave) return;
    timer.current = window.setInterval(() => {
      if (useProjectStore.getState().isDirty) {
        void saveProject();
      }
    }, settings.autoSaveIntervalMs);
    return () => clearInterval(timer.current);
  }, [settings.autoSave, settings.autoSaveIntervalMs, saveProject]);
}
