import {
  ProjectRepository,
  loadProjectLayerFeatures,
  useDuckdbStore,
  useFeatureStore,
  useProjectStore,
  useSceneStore,
} from "@survey/core";
import { initCadLayerFromImport } from "@survey/cad";
import { useSurveyServices } from "@/core/providers";
import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";

const repo = new ProjectRepository();

export function useLoadProject(): void {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { bus } = useSurveyServices();

  useEffect(() => {
    if (!projectId) {
      navigate("/");
      return;
    }
    const record = repo.load(projectId);
    if (!record) {
      navigate("/");
      return;
    }

    let cancelled = false;

    void (async () => {
      useFeatureStore.getState().clearAll();
      useDuckdbStore.getState().reset();
      useProjectStore.getState().resetProject({
        id: record.id,
        name: record.name,
        description: record.description,
        layers: record.layers,
        printLayouts: record.printLayouts,
        mapView: record.mapView,
        settings: record.settings,
        dockLayout: record.dockLayout,
      });

      const vectorIds = record.layers
        .filter((l) => l.type === "vector")
        .map((l) => l.id);
      const restored = await loadProjectLayerFeatures(record.id, vectorIds);

      if (cancelled) return;

      for (const [layerId, features] of restored) {
        useFeatureStore.getState().setLayerData(layerId, features);
        const layer = record.layers.find((l) => l.id === layerId);
        if (layer?.metadata?.cadMetadata) {
          initCadLayerFromImport(layer);
        }
      }

      if (record.settings.sceneConfig) {
        useSceneStore.getState().loadConfig(record.settings.sceneConfig);
      } else {
        useSceneStore.getState().reset();
      }

      bus.publish("project.opened", { projectId: record.id });
      bus.publish("project.featuresRestored", {
        projectId: record.id,
        layerCount: restored.size,
      });
    })();

    return () => {
      cancelled = true;
    };
  }, [projectId, navigate, bus]);
}
