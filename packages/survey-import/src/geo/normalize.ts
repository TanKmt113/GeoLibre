/** Normalize GeoJSON roots from converters (KML, GPX, TopoJSON) to FeatureCollection. */
export function normalizeToFeatureCollection(
  input: GeoJSON.GeoJSON,
): GeoJSON.FeatureCollection {
  if (input.type === "FeatureCollection") {
    return input;
  }
  if (input.type === "Feature") {
    return { type: "FeatureCollection", features: [input] };
  }
  return {
    type: "FeatureCollection",
    features: [{ type: "Feature", properties: {}, geometry: input }],
  };
}
