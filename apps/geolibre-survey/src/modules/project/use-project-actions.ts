import {
  ProjectRepository,
  collectProcessingJobSummaries,
  serializeProject,
  useNotificationStore,
  useProcessingStore,
  useProjectStore,
} from "@survey/core";
import { useSurveyServices } from "@/core/providers";
import { useCallback } from "react";

const repo = new ProjectRepository();

export function useProjectActions() {
  const { bus, workers } = useSurveyServices();
  const addToast = useNotificationStore((s) => s.addToast);

  const saveProject = useCallback(async () => {
    const state = useProjectStore.getState();
    if (!state.id) return;
    const existing = repo.load(state.id);
    const processing = useProcessingStore.getState();
    const processingJobSummaries = collectProcessingJobSummaries({
      workerJobs: workers.listJobs(),
      transformations: processing.transformations,
      exports: processing.exports,
      validations: processing.validations,
      previous: existing?.processingJobSummaries,
    });
    const record = serializeProject({
      id: state.id,
      name: state.name,
      description: state.description,
      layers: state.layers,
      mapView: state.mapView,
      settings: state.settings,
      dockLayout: state.dockLayout,
      createdAt: existing?.createdAt,
      processingJobSummaries,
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
  }, [bus, addToast, workers]);

  const closeProject = useCallback(() => {
    useProjectStore.getState().clearProject();
  }, []);

  return { saveProject, closeProject, repo };
}
