#!/usr/bin/env node
/**
 * Generate minimal Phase 5 binary fixtures (LAS 1.2 + GeoTIFF DEM/COG).
 * Run: node scripts/generate-phase5-samples.mjs
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function writeLas(outPath, pointCount) {
  const pointRecordLength = 20;
  const headerSize = 227;
  const offsetToPoints = headerSize;
  const buf = Buffer.alloc(headerSize + pointCount * pointRecordLength);
  buf.write("LASF", 0);
  buf.writeUInt16LE(1, 24);
  buf.writeUInt16LE(0, 26);
  buf.writeUInt32LE(pointCount, 107);
  buf.writeUInt16LE(pointRecordLength, 105);
  buf.writeUInt32LE(offsetToPoints, 96);
  buf.write("VN-2000     ", 200, 32, "ascii");
  for (let i = 0; i < pointCount; i++) {
    const o = offsetToPoints + i * pointRecordLength;
    const x = 580000 + (i % 100) * 0.5;
    const y = 2325000 + Math.floor(i / 100) * 0.5;
    const z = 25 + (i % 10) * 0.1;
    buf.writeInt32LE(Math.round(x * 100), o);
    buf.writeInt32LE(Math.round(y * 100), o + 4);
    buf.writeInt32LE(Math.round(z * 100), o + 8);
    buf.writeUInt16LE(i % 256, o + 12);
    buf.writeUInt8(i % 5, o + 16);
  }
  writeFileSync(outPath, buf);
}

/** Minimal single-band GeoTIFF (256×256 float32) without external deps. */
function writeMinimalGeoTiff(outPath, width, height, bands, origin, pixelSize) {
  const stripByteCount = width * height * 4 * bands;
  const ifdOffset = 8;
  const stripOffset = ifdOffset + 16 * 12 + 4;
  const geoExtra = 64;
  const total = stripOffset + stripByteCount + geoExtra;
  const buf = Buffer.alloc(total);
  buf.writeUInt16LE(0x4949, 0);
  buf.writeUInt16LE(42, 2);
  buf.writeUInt32LE(ifdOffset, 4);
  buf.writeUInt16LE(12, ifdOffset);
  let entry = 0;
  const tag = (id, type, count, val) => {
    const o = ifdOffset + 2 + entry * 12;
    buf.writeUInt16LE(id, o);
    buf.writeUInt16LE(type, o + 2);
    buf.writeUInt32LE(count, o + 4);
    buf.writeUInt32LE(val, o + 8);
    entry++;
  };
  tag(256, 4, 1, width);
  tag(257, 4, 1, height);
  tag(258, 3, 1, 32);
  tag(259, 3, 1, 1);
  tag(262, 3, 1, bands === 1 ? 1 : 2);
  tag(273, 4, 1, stripOffset);
  tag(277, 3, 1, bands);
  tag(278, 4, 1, height);
  tag(279, 4, 1, stripByteCount);
  tag(284, 3, 1, 1);
  tag(339, 3, 1, 3);
  tag(33550, 12, 3, stripOffset + stripByteCount);
  tag(33922, 12, 6, stripOffset + stripByteCount + 24);
  buf.writeDoubleLE(pixelSize, stripOffset + stripByteCount);
  buf.writeDoubleLE(pixelSize, stripOffset + stripByteCount + 8);
  buf.writeDoubleLE(0, stripOffset + stripByteCount + 16);
  buf.writeDoubleLE(origin[0], stripOffset + stripByteCount + 24);
  buf.writeDoubleLE(origin[1], stripOffset + stripByteCount + 32);
  buf.writeDoubleLE(0, stripOffset + stripByteCount + 40);
  for (let i = 0; i < width * height * bands; i++) {
    buf.writeFloatLE(20 + (i % 97) * 0.1, stripOffset + i * 4);
  }
  writeFileSync(outPath, buf);
}

mkdirSync(join(root, "sample-data/survey/lidar"), { recursive: true });
mkdirSync(join(root, "sample-data/survey/raster"), { recursive: true });
mkdirSync(join(root, "sample-data/survey/terrain"), { recursive: true });

writeLas(join(root, "sample-data/survey/lidar/synthetic-points.las"), 10_000);
writeMinimalGeoTiff(
  join(root, "sample-data/survey/raster/sample-cog.tif"),
  256,
  256,
  3,
  [105.78, 21.02],
  0.0001,
);
writeMinimalGeoTiff(
  join(root, "sample-data/survey/terrain/sample-dem.tif"),
  128,
  128,
  1,
  [105.78, 21.02],
  0.001,
);

console.log("Phase 5 sample fixtures written.");
