import { ProjectRepository, useDuckdbStore, useFeatureStore, useProjectStore } from "@survey/core";
import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";

const repo = new ProjectRepository();

export function useLoadProject(): void {
  const { projectId } = useParams();
  const navigate = useNavigate();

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
    useFeatureStore.getState().clearAll();
    useDuckdbStore.getState().reset();
    useProjectStore.getState().resetProject({
      id: record.id,
      name: record.name,
      description: record.description,
      layers: record.layers,
      mapView: record.mapView,
      settings: record.settings,
      dockLayout: record.dockLayout,
    });
  }, [projectId, navigate]);
}
