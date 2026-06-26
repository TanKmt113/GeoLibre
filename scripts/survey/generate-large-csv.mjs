#!/usr/bin/env node
/** Generate large CSV fixture for DuckDB performance tests. */
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const outDir = join(root, "sample-data/survey/large");
mkdirSync(outDir, { recursive: true });

const rows = ["id,name,lat,lon,elevation"];
for (let i = 0; i < 100_000; i++) {
  const lat = 21 + (i % 1000) * 0.0001;
  const lon = 105.8 + (i % 1000) * 0.0001;
  const elev = (i % 500) - 50;
  rows.push(`${i},Station-${i},${lat.toFixed(6)},${lon.toFixed(6)},${elev}`);
}

writeFileSync(join(outDir, "stations-100k.csv"), rows.join("\n"), "utf8");
console.log(`Wrote ${rows.length - 1} rows to stations-100k.csv`);
