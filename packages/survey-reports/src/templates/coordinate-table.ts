import type { GeoFeature } from "@survey/core";
import type { ReportData } from "../report-data.js";

export function buildCoordinateTable(
  features: GeoFeature[],
  crsDisplay = "VN-2000",
): ReportData {
  const rows = features.map((f, i) => {
    const props = f.properties ?? {};
    const coords =
      f.geometry?.type === "Point" ? f.geometry.coordinates : undefined;
    return {
      point_id: props.id ?? f.id ?? `P${i + 1}`,
      easting: props.easting ?? coords?.[0] ?? "",
      northing: props.northing ?? coords?.[1] ?? "",
      elevation: props.elevation ?? props.z ?? "",
      longitude: coords?.[0] ?? "",
      latitude: coords?.[1] ?? "",
      crs: crsDisplay,
    };
  });

  return {
    title: "Coordinate table",
    columns: [
      "point_id",
      "easting",
      "northing",
      "elevation",
      "longitude",
      "latitude",
      "crs",
    ],
    rows,
    summary: { featureCount: rows.length, crsDisplay },
  };
}
