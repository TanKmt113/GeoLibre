import type { LayerNode, GeoFeature, StyleDefinition } from "@survey/core";
import {
  calculateBounds,
  countFeatures,
  detectGeometryType,
} from "./geo/bounds.js";
import { StyleResolver } from "./styles/style-resolver.js";

export interface LayerBuildResult {
  layer: LayerNode;
  style: StyleDefinition;
  stats: {
    featureCount: number;
    bounds: [number, number, number, number];
    geometryType: ReturnType<typeof detectGeometryType>;
  };
}

export class LayerBuilder {
  constructor(private styles = new StyleResolver()) {}

  fromTabular(
    features: GeoFeature[],
    meta: {
      fileName: string;
      formatId: string;
      jobId: string;
      layerIndex: number;
      order: number;
    },
  ): LayerBuildResult {
    return this.fromGeoJSON(features, meta);
  }

  fromGeoJSON(
    features: GeoFeature[],
    meta: {
      fileName: string;
      formatId: string;
      jobId: string;
      layerIndex: number;
      order: number;
    },
  ): LayerBuildResult {
    const geometryType = detectGeometryType(features);
    const bounds = calculateBounds(features) ?? [0, 0, 0, 0];
    const labelKey = inferLabelKey(features);
    const style = this.styles.createDefault(geometryType, meta.layerIndex, labelKey);
    const layerId = crypto.randomUUID();
    const tagged = features.map((f) => ({ ...f, layerId }));

    const layer: LayerNode = {
      id: layerId,
      type: "vector",
      name: meta.fileName.replace(/\.[^.]+$/, ""),
      visible: true,
      opacity: 1,
      parentId: null,
      order: meta.order,
      metadata: {
        source: {
          fileName: meta.fileName,
          formatId: meta.formatId,
          importedAt: new Date().toISOString(),
          importJobId: meta.jobId,
        },
        stats: {
          featureCount: countFeatures(tagged),
          bounds,
          attributeFields: inferFields(tagged),
        },
        geometryType,
        style,
      },
    };

    return {
      layer,
      style,
      stats: {
        featureCount: tagged.length,
        bounds,
        geometryType,
      },
    };
  }
}

function inferFields(features: GeoFeature[]) {
  const sample = features[0]?.properties ?? {};
  return Object.keys(sample).map((name) => ({
    name,
    type: typeof sample[name] === "number" ? ("number" as const) : ("string" as const),
  }));
}

function inferLabelKey(features: GeoFeature[]): string | undefined {
  const sample = features[0]?.properties ?? {};
  return Object.keys(sample).find((k) => typeof sample[k] === "string");
}
