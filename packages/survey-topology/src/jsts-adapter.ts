import GeoJSONReader from "jsts/org/locationtech/jts/io/GeoJSONReader.js";
import GeoJSONWriter from "jsts/org/locationtech/jts/io/GeoJSONWriter.js";
import type Geometry from "jsts/org/locationtech/jts/geom/Geometry.js";

const reader = new GeoJSONReader();
const writer = new GeoJSONWriter();

/** Read GeoJSON geometry into a JSTS geometry. */
export function readGeometry(geometry: GeoJSON.Geometry): Geometry {
  const parsed = reader.read(geometry);
  if (!parsed || typeof parsed !== "object" || !("getGeometryType" in parsed)) {
    throw new Error("Failed to read geometry");
  }
  return parsed as Geometry;
}

/** Read a GeoJSON feature geometry into JSTS. */
export function readFeatureGeometry(feature: GeoJSON.Feature): Geometry {
  if (!feature.geometry) throw new Error("Feature has no geometry");
  return readGeometry(feature.geometry);
}

/** Write JSTS geometry back to GeoJSON. */
export function writeGeometry(geometry: Geometry): GeoJSON.Geometry {
  return writer.write(geometry) as GeoJSON.Geometry;
}

/** Wrap JSTS geometry as a GeoJSON feature. */
export function writeFeature(
  geometry: Geometry,
  properties: GeoJSON.GeoJsonProperties = {},
): GeoJSON.Feature {
  return { type: "Feature", properties: properties ?? {}, geometry: writeGeometry(geometry) };
}

/** Explode GeometryCollection / MultiPolygon into individual polygon features. */
export function explodeToFeatures(
  geometry: Geometry,
  baseProps: GeoJSON.GeoJsonProperties = {},
): GeoJSON.Feature[] {
  const type = geometry.getGeometryType();
  if (type === "GeometryCollection") {
    const n = geometry.getNumGeometries();
    const out: GeoJSON.Feature[] = [];
    for (let i = 0; i < n; i++) {
      out.push(...explodeToFeatures(geometry.getGeometryN(i), baseProps));
    }
    return out;
  }
  if (type === "MultiPolygon") {
    const out: GeoJSON.Feature[] = [];
    const n = geometry.getNumGeometries();
    for (let i = 0; i < n; i++) {
      out.push(writeFeature(geometry.getGeometryN(i), { ...baseProps, part: i }));
    }
    return out;
  }
  return [writeFeature(geometry, baseProps)];
}
