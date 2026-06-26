import type { CrsInfo, ImportIssue } from "@survey/core";
import type { ImportWorkerRequest, ImportWorkerResponse } from "@survey/workers";
import {
  calculateBounds,
  countFeatures,
  detectGeometryType,
  featuresFromCollection,
  normalizeToFeatureCollection,
  validateFeatureCollection,
} from "@survey/import/worker";
import { unzipSync } from "fflate";
import shp from "shpjs";

const cancelled = new Set<string>();

self.onmessage = (event: MessageEvent<ImportWorkerRequest>) => {
  const msg = event.data;
  if (msg.kind === "cancel") {
    cancelled.add(msg.jobId);
    return;
  }

  const { jobId, buffer, fileName } = msg;
  const post = (response: ImportWorkerResponse) => self.postMessage(response);

  void (async () => {
    if (cancelled.has(jobId)) return;

    try {
      post({ kind: "progress", jobId, percent: 10, stage: "detect" });

      const bytes = new Uint8Array(buffer);
      const prjText = extractPrjText(bytes, fileName);
      const sidecarWarnings = detectSidecarWarnings(bytes, fileName);

      post({ kind: "progress", jobId, percent: 40, stage: "parsing" });

      let collection: GeoJSON.FeatureCollection;
      try {
        const raw = await shp(buffer);
        collection = normalizeShapefileResult(raw);
      } catch (error) {
        const detail = error instanceof Error ? error.message : String(error);
        if (/shx|index/i.test(detail)) {
          post({
            kind: "error",
            jobId,
            code: "MISSING_SHX",
            message: "Shapefile index (.shx) is missing or corrupt",
          });
          return;
        }
        post({
          kind: "error",
          jobId,
          code: "CORRUPT_FILE",
          message: "Could not parse shapefile",
        });
        return;
      }

      if (cancelled.has(jobId)) {
        post({
          kind: "error",
          jobId,
          code: "CANCELLED",
          message: "Import cancelled",
        });
        return;
      }

      const validation = validateFeatureCollection(collection);
      const extraWarnings: ImportIssue[] = [...sidecarWarnings];
      if (!prjText) {
        extraWarnings.push({
          code: "INVALID_CRS",
          message: "No .prj file — coordinate system must be confirmed after import",
        });
      }
      validation.warnings.push(...extraWarnings);

      const features = featuresFromCollection(collection);
      if (features.length === 0) {
        post({
          kind: "error",
          jobId,
          code: "EMPTY_FILE",
          message: "Shapefile contains no features",
        });
        return;
      }

      const bounds = calculateBounds(features);
      const geometryType = detectGeometryType(features);
      const featureCount = countFeatures(features);
      const crs = parseCrsFromPrj(prjText);

      post({ kind: "progress", jobId, percent: 90, stage: "validating" });

      if (msg.kind === "preview") {
        post({
          kind: "preview-result",
          jobId,
          payload: {
            preview: {
              validation,
              geometryType,
              featureCount,
              bounds,
              sampleFeatures: features.slice(0, 50),
              crs,
            },
          },
        });
        return;
      }

      if (cancelled.has(jobId)) {
        post({
          kind: "error",
          jobId,
          code: "CANCELLED",
          message: "Import cancelled",
        });
        return;
      }

      post({ kind: "progress", jobId, percent: 100, stage: "complete" });
      post({ kind: "parse-result", jobId, features });
    } catch {
      post({
        kind: "error",
        jobId,
        code: "CORRUPT_FILE",
        message: "Shapefile parse failed",
      });
    }
  })();
};

function normalizeShapefileResult(value: unknown): GeoJSON.FeatureCollection {
  if (Array.isArray(value)) {
    const collections = value.map((item) =>
      normalizeToFeatureCollection(item as GeoJSON.GeoJSON),
    );
    return {
      type: "FeatureCollection",
      features: collections.flatMap((fc) => fc.features),
    };
  }
  return normalizeToFeatureCollection(value as GeoJSON.GeoJSON);
}

function isZipArchive(bytes: Uint8Array, fileName?: string): boolean {
  if (fileName?.toLowerCase().endsWith(".zip")) return true;
  return bytes.length >= 2 && bytes[0] === 0x50 && bytes[1] === 0x4b;
}

function extractPrjText(bytes: Uint8Array, fileName?: string): string | undefined {
  if (!isZipArchive(bytes, fileName)) return undefined;
  try {
    const entries = unzipSync(bytes);
    for (const [name, data] of Object.entries(entries)) {
      if (name.toLowerCase().endsWith(".prj")) {
        return new TextDecoder("utf-8").decode(data);
      }
    }
  } catch {
    /* shpjs may still parse the archive */
  }
  return undefined;
}

function detectSidecarWarnings(
  bytes: Uint8Array,
  fileName?: string,
): ImportIssue[] {
  const warnings: ImportIssue[] = [];
  if (!isZipArchive(bytes, fileName)) return warnings;

  try {
    const entries = unzipSync(bytes);
    const names = Object.keys(entries).map((n) => n.toLowerCase());
    const hasDbf = names.some((n) => n.endsWith(".dbf"));
    const hasShx = names.some((n) => n.endsWith(".shx"));
    if (!hasDbf) {
      warnings.push({
        code: "MISSING_COORDINATES",
        message: "No .dbf file — attributes will be unavailable",
      });
    }
    if (!hasShx) {
      warnings.push({
        code: "CORRUPT_FILE",
        message: "No .shx index file in archive",
      });
    }
  } catch {
    /* parser will surface hard errors */
  }
  return warnings;
}

function parseCrsFromPrj(prjText?: string): CrsInfo {
  if (!prjText?.trim()) {
    return { epsg: null, wkt: null, assumed: false };
  }
  const wkt = prjText.trim();
  const epsgMatch = /EPSG["']?\s*,?\s*(\d+)/i.exec(wkt);
  return {
    epsg: epsgMatch ? Number(epsgMatch[1]) : null,
    wkt,
    assumed: false,
  };
}
