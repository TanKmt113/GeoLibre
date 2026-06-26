import type { LayerSyncController } from "../layer-sync-controller.js";

const FLASH_MS = 1200;

export function flashFeature(
  sync: LayerSyncController,
  layerId: string,
  featureId: string,
): void {
  sync.setFeatureState(layerId, featureId, { flash: true });
  window.setTimeout(() => {
    sync.setFeatureState(layerId, featureId, { flash: false });
  }, FLASH_MS);
}
