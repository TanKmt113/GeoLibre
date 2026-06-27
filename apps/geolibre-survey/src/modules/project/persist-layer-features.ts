import {
  saveProjectLayerFeatures,
  useFeatureStore,
  useProjectStore,
} from "@survey/core";

/** Write vector layer geometry to IndexedDB for reload without re-import. */
export async function persistProjectLayerFeatures(): Promise<void> {
  const projectId = useProjectStore.getState().id;
  if (!projectId) return;

  const vectorLayers = useProjectStore
    .getState()
    .layers.filter((l) => l.type === "vector");

  await saveProjectLayerFeatures(
    projectId,
    vectorLayers.map((layer) => ({
      id: layer.id,
      features: useFeatureStore
        .getState()
        .getFeaturePage(
          layer.id,
          0,
          useFeatureStore.getState().getFeatureCount(layer.id),
        ),
    })),
  );
}
