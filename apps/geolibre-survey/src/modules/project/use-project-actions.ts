import {
  ProjectRepository,
  serializeProject,
  useNotificationStore,
  useProjectStore,
} from "@survey/core";
import { useSurveyServices } from "@/core/providers";
import { useCallback } from "react";

const repo = new ProjectRepository();

export function useProjectActions() {
  const { bus } = useSurveyServices();
  const addToast = useNotificationStore((s) => s.addToast);

  const saveProject = useCallback(async () => {
    const state = useProjectStore.getState();
    if (!state.id) return;
    const existing = repo.load(state.id);
    const record = serializeProject({
      id: state.id,
      name: state.name,
      description: state.description,
      layers: state.layers,
      mapView: state.mapView,
      settings: state.settings,
      dockLayout: state.dockLayout,
      createdAt: existing?.createdAt,
    });
    try {
      repo.save(record);
      state.markSaved();
      bus.publish("project.saved", { projectId: state.id });
      addToast("Project saved", "success");
    } catch (e) {
      addToast(
        e instanceof Error ? e.message : "Save failed",
        "error",
      );
    }
  }, [bus, addToast]);

  const closeProject = useCallback(() => {
    useProjectStore.getState().clearProject();
  }, []);

  return { saveProject, closeProject, repo };
}
