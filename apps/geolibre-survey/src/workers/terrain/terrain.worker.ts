import type { TerrainWorkerRequest, TerrainWorkerResponse } from "@survey/workers";
import { fromArrayBuffer } from "geotiff";
import { computeDerivative } from "../../../../../packages/survey-terrain/src/derivatives.js";
import type { DemGrid } from "../../../../../packages/survey-terrain/src/dem-loader.js";
import { resampleProfile } from "../../../../../packages/survey-terrain/src/profile.js";

async function gridFromBuffer(buffer: ArrayBuffer): Promise<DemGrid> {
  const tiff = await fromArrayBuffer(buffer);
  const image = await tiff.getImage();
  const width = image.getWidth();
  const height = image.getHeight();
  const [originX, originY] = image.getOrigin();
  const [resX, resY] = image.getResolution();
  const rasters = await image.readRasters();
  const raw = (Array.isArray(rasters) ? rasters[0] : rasters) as ArrayLike<number>;
  const elevations = Float32Array.from(raw as Iterable<number>);
  const bbox = image.getBoundingBox();
  const nodata = image.getGDALNoData();
  return {
    id: "worker",
    uri: "buffer",
    width,
    height,
    elevations,
    originX,
    originY,
    resX: Math.abs(resX),
    resY: Math.abs(resY),
    nodata: nodata != null && Number.isFinite(nodata) ? nodata : null,
    bounds: [bbox[0], bbox[1], bbox[2], bbox[3]],
  };
}

self.onmessage = async (ev: MessageEvent<TerrainWorkerRequest>) => {
  const msg = ev.data;
  if (msg.type === "cancel") return;

  try {
    if (msg.type === "load-dem") {
      const grid = await gridFromBuffer(msg.buffer);
      const response: TerrainWorkerResponse = {
        type: "dem-ready",
        jobId: msg.jobId,
        layerId: msg.jobId,
        width: grid.width,
        height: grid.height,
      };
      self.postMessage(response);
      return;
    }

    if (msg.type === "derivative") {
      const grid = (msg as { grid?: DemGrid }).grid;
      if (!grid) throw new Error("derivative requires grid payload");
      computeDerivative(grid, msg.kind as never);
      const response: TerrainWorkerResponse = {
        type: "progress",
        jobId: msg.jobId,
        percent: 100,
      };
      self.postMessage(response);
      return;
    }

    if (msg.type === "profile") {
      const grid = (msg as { grid?: DemGrid }).grid;
      if (!grid) throw new Error("profile requires grid payload");
      const samples = resampleProfile(grid, msg.line.coordinates, msg.stepM);
      const response: TerrainWorkerResponse = {
        type: "profile-ready",
        jobId: msg.jobId,
        samples: samples.map((s) => ({
          chainageM: s.distanceM,
          elevationM: s.elevationM,
        })),
      };
      self.postMessage(response);
      return;
    }

    throw new Error(`Unsupported terrain worker request: ${(msg as { type: string }).type}`);
  } catch (err) {
    const response: TerrainWorkerResponse = {
      type: "error",
      jobId: "jobId" in msg ? msg.jobId : "unknown",
      code: "TERRAIN_WORKER_FAILED",
      message: err instanceof Error ? err.message : "terrain worker failed",
    };
    self.postMessage(response);
  }
};
