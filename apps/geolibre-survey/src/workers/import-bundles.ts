import geojsonWorkerUrl from "./import/geojson.worker?worker&url";
import csvWorkerUrl from "./import/csv.worker?worker&url";
import excelWorkerUrl from "./import/excel.worker?worker&url";
import kmlWorkerUrl from "./import/kml.worker?worker&url";
import gpxWorkerUrl from "./import/gpx.worker?worker&url";
import topojsonWorkerUrl from "./import/topojson.worker?worker&url";
import shapefileWorkerUrl from "./import/shapefile.worker?worker&url";

/** Vite-resolved worker asset URLs for production builds. */
export const IMPORT_WORKER_URLS = {
  geojson: geojsonWorkerUrl,
  csv: csvWorkerUrl,
  excel: excelWorkerUrl,
  kml: kmlWorkerUrl,
  gpx: gpxWorkerUrl,
  topojson: topojsonWorkerUrl,
  shapefile: shapefileWorkerUrl,
} as const;
