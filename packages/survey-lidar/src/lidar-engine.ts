import type { createEventBus } from "@survey/core";
import type { PointCloudDataset, PointCloudFormat, PointAttributeFlags } from "./types.js";
import {
  parseLasBuffer,
  probeLasSource,
  readFullLasSource,
} from "./parsers/las-parser.js";
import { parseLazBuffer } from "./parsers/laz-parser.js";
import { openCopcSource } from "./parsers/copc-reader.js";
import { fetchEptManifest } from "./parsers/ept-reader.js";
import { buildOctree, flattenOctreeNodes } from "./octree/octree-builder.js";
import type { ParsedPointBatch } from "./parsers/las-parser.js";
import type { OctreeNode } from "./octree/octree-builder.js";
import { GpuUploadQueue } from "./gpu-upload-queue.js";
import { PointCloudRenderer } from "./point-cloud-renderer.js";

export interface LidarProbeResult {
  format: PointCloudFormat;
  pointCount: number;
  bounds: [number, number, number, number, number, number];
  attributes: PointAttributeFlags;
}

export interface OpenPointCloudRequest {
  sourceUri: string | File;
  format?: PointCloudFormat;
  layerId: string;
  name?: string;
  crs?: string;
}

export interface PointCloudStatistics {
  pointCount: number;
  bounds: [number, number, number, number, number, number];
  densityPerM2?: number;
}

interface DatasetEntry {
  dataset: PointCloudDataset;
  batch: ParsedPointBatch;
  octree: OctreeNode;
  renderer: PointCloudRenderer;
  cancelled: boolean;
}

export interface LidarEngineDeps {
  bus: ReturnType<typeof createEventBus>;
}

export class LidarEngine {
  readonly status = "ready" as const;
  private datasets = new Map<string, DatasetEntry>();
  private uploadQueue = new GpuUploadQueue();

  constructor(private readonly deps: LidarEngineDeps) {}

  async probe(source: string | File): Promise<LidarProbeResult> {
    const lower =
      source instanceof File
        ? source.name.toLowerCase()
        : source.toLowerCase();
    if (lower.includes(".copc") || lower.endsWith(".copc.laz")) {
      const copc = await openCopcSource(source);
      return {
        format: "copc",
        pointCount: copc.pointCount,
        bounds: copc.bounds,
        attributes: {
          hasRgb: true,
          hasIntensity: true,
          hasClassification: true,
          hasGpsTime: false,
          hasReturnNumber: false,
        },
      };
    }
    if (lower.includes("ept.json") || lower.includes("/ept")) {
      const manifest = await fetchEptManifest(
        source instanceof File ? source.name : source,
      );
      return {
        format: "ept",
        pointCount: manifest.pointCount,
        bounds: manifest.bounds,
        attributes: {
          hasRgb: manifest.schema.includes("Red"),
          hasIntensity: manifest.schema.includes("Intensity"),
          hasClassification: manifest.schema.includes("Classification"),
          hasGpsTime: false,
          hasReturnNumber: false,
        },
      };
    }
    const header = await probeLasSource(source);
    return {
      format: header.format,
      pointCount: header.pointCount,
      bounds: header.bounds,
      attributes: header.attributes,
    };
  }

  async open(request: OpenPointCloudRequest): Promise<PointCloudDataset> {
    const datasetId = `lidar-${crypto.randomUUID().slice(0, 8)}`;
    const jobId = datasetId;
    this.deps.bus.publish("lidar.load.progress", { jobId, percent: 0 });

    const format =
      request.format ??
      detectFormat(
        request.sourceUri,
        request.sourceUri instanceof File
          ? request.sourceUri.name
          : String(request.sourceUri),
      );

    let batch: ParsedPointBatch;
    if (format === "copc") {
      const copc = await openCopcSource(
        request.sourceUri,
        request.name,
      );
      this.deps.bus.publish("lidar.load.progress", { jobId, percent: 40 });
      const buffer = await readFullLasSource(request.sourceUri);
      batch = await parseLazBuffer(buffer);
      batch.header.pointCount = copc.pointCount;
      batch.bounds = copc.bounds;
    } else if (format === "ept") {
      const manifest = await fetchEptManifest(
        request.sourceUri instanceof File
          ? request.sourceUri.name
          : request.sourceUri,
        request.name,
      );
      this.deps.bus.publish("lidar.load.progress", { jobId, percent: 30 });
      const tileUrl = manifest.tileUrlTemplate.replace("{key}", "0-0-0-0");
      const buffer = await readFullLasSource(tileUrl);
      batch = await parseLazBuffer(buffer);
      batch.bounds = manifest.bounds;
      batch.header.pointCount = manifest.pointCount;
    } else {
      const buffer = await readFullLasSource(request.sourceUri);
      this.deps.bus.publish("lidar.load.progress", { jobId, percent: 30 });
      batch =
        format === "laz"
          ? await parseLazBuffer(buffer)
          : await parseLasBuffer(buffer, "las");
    }

    this.uploadQueue.enqueue(datasetId, batch.positions.buffer);
    this.uploadQueue.flush();

    const octree = buildOctree(batch.positions, batch.count);
    const flatNodes = flattenOctreeNodes(octree);
    for (const node of flatNodes) {
      this.deps.bus.publish("lidar.node.ready", {
        datasetId,
        nodeKey: node.key,
      });
    }

    const dataset: PointCloudDataset = {
      id: datasetId,
      name:
        request.name ??
        (request.sourceUri instanceof File
          ? request.sourceUri.name
          : request.layerId),
      format,
      pointCount: batch.count,
      bounds: batch.bounds,
      attributes: batch.header.attributes,
      nodes: flatNodes.map((n) => ({
        id: n.key,
        level: n.level,
        pointCount: n.pointCount,
        bounds: [
          n.bounds.minX,
          n.bounds.minY,
          n.bounds.minZ,
          n.bounds.maxX,
          n.bounds.maxY,
          n.bounds.maxZ,
        ],
      })),
      crs: request.crs,
    };

    const renderer = new PointCloudRenderer();
    renderer.attach(dataset, batch);

    this.datasets.set(datasetId, {
      dataset,
      batch,
      octree,
      renderer,
      cancelled: false,
    });

    this.deps.bus.publish("lidar.load.progress", { jobId, percent: 100 });
    this.deps.bus.publish("lidar.load.completed", {
      datasetId,
      layerId: request.layerId,
      pointCount: batch.count,
    });

    return dataset;
  }

  async getStatistics(datasetId: string): Promise<PointCloudStatistics> {
    const entry = this.datasets.get(datasetId);
    if (!entry) throw new Error(`Unknown dataset: ${datasetId}`);
    const [minX, minY, , maxX, maxY] = entry.dataset.bounds;
    const area = Math.max(1, (maxX - minX) * (maxY - minY));
    return {
      pointCount: entry.dataset.pointCount,
      bounds: entry.dataset.bounds,
      densityPerM2: entry.dataset.pointCount / area,
    };
  }

  getRenderer(datasetId: string): PointCloudRenderer | null {
    return this.datasets.get(datasetId)?.renderer ?? null;
  }

  getDataset(datasetId: string): PointCloudDataset | null {
    return this.datasets.get(datasetId)?.dataset ?? null;
  }

  getOctree(datasetId: string): OctreeNode | null {
    return this.datasets.get(datasetId)?.octree ?? null;
  }

  cancel(datasetId: string): void {
    const entry = this.datasets.get(datasetId);
    if (!entry) return;
    entry.cancelled = true;
    entry.renderer.detach();
    this.datasets.delete(datasetId);
  }
}

function detectFormat(source: string | File, label: string): PointCloudFormat {
  const lower = label.toLowerCase();
  if (lower.includes(".copc") || lower.endsWith(".copc.laz")) return "copc";
  if (lower.includes("ept")) return "ept";
  if (lower.endsWith(".laz")) return "laz";
  return "las";
}
