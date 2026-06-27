import type { PointColorMode, BBox3D } from "@survey/core";
import type { Layer } from "@deck.gl/core";
import { PointCloudLayer } from "@deck.gl/layers";
import { colorsForMode } from "./color-modes.js";
import { edlMaterial } from "./edl-pass.js";
import type { ParsedPointBatch } from "./parsers/las-parser.js";
import type { PointCloudDataset } from "./types.js";
import { pickPointFromDeck, type PointPickResult, type DeckPicker } from "./point-picker.js";

export interface PointCloudRendererOptions {
  colorMode?: PointColorMode;
  pointSize?: number;
  edlEnabled?: boolean;
  opacity?: number;
  clippingBox?: BBox3D | null;
}

export class PointCloudRenderer {
  private dataset: PointCloudDataset | null = null;
  private batch: ParsedPointBatch | null = null;
  private projectLayerId: string | null = null;
  private options: PointCloudRendererOptions = {
    colorMode: "elevation",
    pointSize: 2,
    edlEnabled: false,
    opacity: 1,
    clippingBox: null,
  };

  attach(dataset: PointCloudDataset, batch: ParsedPointBatch): void {
    this.dataset = dataset;
    this.batch = batch;
  }

  attachLayer(projectLayerId: string): void {
    this.projectLayerId = projectLayerId;
  }

  detach(): void {
    this.dataset = null;
    this.batch = null;
    this.projectLayerId = null;
  }

  setColorMode(mode: PointColorMode): void {
    this.options.colorMode = mode;
  }

  setPointSize(px: number): void {
    this.options.pointSize = px;
  }

  setEdlEnabled(enabled: boolean): void {
    this.options.edlEnabled = enabled;
  }

  setClippingBox(box: BBox3D | null): void {
    this.options.clippingBox = box;
  }

  setOpacity(opacity: number): void {
    this.options.opacity = opacity;
  }

  buildLayer(): Layer | null {
    if (!this.dataset || !this.batch) return null;
    const { colorMode, pointSize, edlEnabled, opacity } = this.options;
    const colors = colorsForMode(colorMode ?? "elevation", this.batch);
    const material = edlMaterial(edlEnabled ?? false);
    const layerKey = this.projectLayerId ?? this.dataset.id;
    return new PointCloudLayer({
      id: `pointcloud-${layerKey}`,
      data: {
        length: this.batch.count,
        attributes: {
          getPosition: { value: this.batch.positions, size: 3 },
          ...(colors ? { getColor: { value: colors, size: 4 } } : {}),
        },
      },
      pointSize: pointSize ?? 2,
      opacity: opacity ?? 1,
      pickable: true,
      ...material,
    });
  }

  async pick(deck: DeckPicker, x: number, y: number): Promise<PointPickResult | null> {
    return pickPointFromDeck(deck, x, y);
  }
}

export type { PointPickResult };
