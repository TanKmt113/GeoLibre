import type { LayerNode } from "@survey/core";
import { effective3dOpacity, getLayer3dMetadata } from "@survey/core";
import type { LidarEngine } from "@survey/lidar";
import { selectLodNodes } from "@survey/lidar";
import type { BBox3D } from "@survey/core";
import { sortDeckLayersByProjectOrder } from "./deck-layer-order.js";
import type { Layer } from "@deck.gl/core";

export interface PointCloudSyncDeps {
  getLayers: () => LayerNode[];
  lidar: LidarEngine;
  viewMode: string;
  zoom: number;
  pitch: number;
  center: [number, number];
  globalClippingBox?: BBox3D | null;
}

function pointCloudDatasetId(layer: LayerNode): string | null {
  const meta = layer.metadata as { lidarDatasetId?: string } | undefined;
  return meta?.lidarDatasetId ?? null;
}

export class PointCloudLayerSync {
  constructor(private readonly deps: PointCloudSyncDeps) {}

  buildLayers(): Layer[] {
    if (this.deps.viewMode === "2d") return [];
    const layers: Layer[] = [];
    const pointLayers = this.deps
      .getLayers()
      .filter((l) => l.type === "pointcloud" && l.visible !== false);

    for (const layer of pointLayers) {
      const datasetId = pointCloudDatasetId(layer);
      if (!datasetId) continue;
      const renderer = this.deps.lidar.getRenderer(datasetId);
      if (!renderer) continue;

      const layer3d = getLayer3dMetadata(layer.metadata);
      renderer.attachLayer(layer.id);
      if (layer3d.colorMode) renderer.setColorMode(layer3d.colorMode);
      if (layer3d.pointSize != null) renderer.setPointSize(layer3d.pointSize);
      if (layer3d.edlEnabled != null) renderer.setEdlEnabled(layer3d.edlEnabled);
      const clip = layer3d.clippingBox ?? this.deps.globalClippingBox ?? null;
      renderer.setClippingBox(clip);
      renderer.setOpacity(effective3dOpacity(layer.opacity ?? 1, layer3d));

      const octree = this.deps.lidar.getOctree(datasetId);
      if (octree) {
        const lodBias = 1 + (layer3d.lodBias ?? 0);
        selectLodNodes(
          octree,
          {
            zoom: this.deps.zoom,
            pitch: this.deps.pitch,
            center: this.deps.center,
          },
          lodBias,
        );
      }

      const deckLayer = renderer.buildLayer();
      if (deckLayer) layers.push(deckLayer);
    }

    return sortDeckLayersByProjectOrder(layers, this.deps.getLayers());
  }
}
