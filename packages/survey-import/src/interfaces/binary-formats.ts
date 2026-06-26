/** Placeholder registrations for Phase 3 binary GIS parsers. */
export interface BinaryFormatImporter {
  id: "shapefile" | "filegdb" | "geopackage";
  supported: false;
  label: string;
}

export const BINARY_FORMAT_STUBS: BinaryFormatImporter[] = [
  { id: "shapefile", supported: false, label: "ESRI Shapefile" },
  { id: "filegdb", supported: false, label: "File Geodatabase" },
  { id: "geopackage", supported: false, label: "GeoPackage" },
];
