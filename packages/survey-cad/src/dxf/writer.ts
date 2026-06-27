import type { DxfExportOptions, DxfWriteInput } from "../types.js";
import { calculateBounds } from "../geo/bounds.js";
import { DxfTextBuilder, fmtNum } from "./dxf-text.js";
import { collectLayersFromFeatures, writeLayerTable } from "./layer-writer.js";
import { writeFeatureEntities } from "./feature-writer.js";

const DEFAULT_VERSION = "AC1015";

/** Write a metric DXF (R2000-compatible) from GeoJSON features. */
export function writeDxf(input: DxfWriteInput, options: DxfExportOptions = {}): ArrayBuffer {
  const version = options.version ?? DEFAULT_VERSION;
  const metric = options.metricUnits !== false;
  const layers =
    input.layers.length > 0
      ? input.layers
      : collectLayersFromFeatures(input.features);

  const bounds = calculateBounds(
    input.features.map((f, i) => ({
      id: String(f.id ?? `f-${i}`),
      type: "Feature" as const,
      layerId: "",
      geometry: f.geometry,
      properties: f.properties ?? {},
    })),
  ) ?? [0, 0, 1, 1];

  const doc = new DxfTextBuilder();
  writeHeader(doc, version, metric, bounds);
  doc.endSection();

  doc.section("TABLES");
  appendBuilder(doc, writeLayerTable(layers));
  doc.endSection();

  doc.section("ENTITIES");
  appendBuilder(doc, writeFeatureEntities(input.features));
  doc.endSection();

  doc.pair(0, "EOF");
  return doc.toArrayBuffer();
}

function writeHeader(
  doc: DxfTextBuilder,
  version: string,
  metric: boolean,
  bounds: [number, number, number, number],
): void {
  doc.section("HEADER");
  doc.pair(9, "$ACADVER").pair(1, version);
  if (metric) {
    doc.pair(9, "$INSUNITS").pair(70, 6);
  }
  doc
    .pair(9, "$EXTMIN")
    .pair(10, fmtNum(bounds[0]))
    .pair(20, fmtNum(bounds[1]))
    .pair(30, "0")
    .pair(9, "$EXTMAX")
    .pair(10, fmtNum(bounds[2]))
    .pair(20, fmtNum(bounds[3]))
    .pair(30, "0");
}

function appendBuilder(target: DxfTextBuilder, source: DxfTextBuilder): void {
  const text = source.toString().trimEnd();
  if (!text) return;
  const pairs = text.split("\n");
  for (let i = 0; i < pairs.length; i += 2) {
    const code = Number(pairs[i]);
    const value = pairs[i + 1] ?? "";
    if (Number.isFinite(code)) target.pair(code, value);
  }
}
