import {
  ProjectRepository,
  collectProcessingJobSummaries,
  serializeProject,
  useNotificationStore,
  useProcessingStore,
  useProjectStore,
  useSceneStore,
} from "@survey/core";
import { useSurveyServices } from "@/core/providers";
import { persistProjectLayerFeatures } from "@/modules/project/persist-layer-features";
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
    const sceneState = useSceneStore.getState();
    const record = serializeProject({
      id: state.id,
      name: state.name,
      description: state.description,
      layers: state.layers,
      mapView: state.mapView,
      settings: {
        ...state.settings,
        sceneConfig: {
          viewMode: sceneState.viewMode,
          projection: sceneState.projection,
          lightingEnabled: sceneState.lightingEnabled,
          fogEnabled: sceneState.fogEnabled,
          fogDensity: sceneState.fogDensity,
          bookmarks: sceneState.bookmarks,
          activeBookmarkId: sceneState.activeBookmarkId,
        },
        defaultViewMode: sceneState.viewMode,
      },
      dockLayout: state.dockLayout,
      createdAt: existing?.createdAt,
      processingJobSummaries,
      printLayouts: state.printLayouts,
    });
    try {
      repo.save(record);
      await persistProjectLayerFeatures();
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
