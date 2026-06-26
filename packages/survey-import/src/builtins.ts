import type { ImporterRegistration } from "@survey/core";

/** Built-in importers — worker URLs registered at app bootstrap. */
export function createBuiltinImporters(
  workerUrls: Partial<Record<string, string>>,
): ImporterRegistration[] {
  const w = (id: string) => workerUrls[id];
  return [
    {
      id: "geojson",
      label: "GeoJSON",
      extensions: [".geojson", ".json"],
      mimeTypes: ["application/geo+json", "application/json"],
      workerUrl: w("geojson"),
      supported: !!w("geojson"),
      priority: 10,
    },
    {
      id: "topojson",
      label: "TopoJSON",
      extensions: [".topojson"],
      workerUrl: w("topojson"),
      supported: !!w("topojson"),
      priority: 9,
    },
    {
      id: "kml",
      label: "KML",
      extensions: [".kml"],
      mimeTypes: ["application/vnd.google-earth.kml+xml"],
      workerUrl: w("kml"),
      supported: !!w("kml"),
      priority: 8,
    },
    {
      id: "gpx",
      label: "GPX",
      extensions: [".gpx"],
      workerUrl: w("gpx"),
      supported: !!w("gpx"),
      priority: 8,
    },
    {
      id: "csv",
      label: "CSV",
      extensions: [".csv"],
      mimeTypes: ["text/csv"],
      workerUrl: w("csv"),
      supported: !!w("csv"),
      priority: 7,
    },
    {
      id: "excel",
      label: "Excel",
      extensions: [".xlsx"],
      workerUrl: w("excel"),
      supported: !!w("excel"),
      priority: 7,
    },
    {
      id: "shapefile",
      label: "Shapefile",
      extensions: [".shp", ".zip"],
      mimeTypes: ["application/zip", "application/x-shapefile"],
      workerUrl: w("shapefile"),
      supported: !!w("shapefile"),
      priority: 6,
    },
    {
      id: "filegdb",
      label: "File Geodatabase",
      extensions: [".gdb"],
      supported: false,
      priority: 0,
    },
    {
      id: "geopackage",
      label: "GeoPackage",
      extensions: [".gpkg"],
      supported: false,
      priority: 0,
    },
  ];
}
