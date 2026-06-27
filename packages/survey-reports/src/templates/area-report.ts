import type { GeoFeature } from "@survey/core";
import { runGeometryOperation } from "@survey/geometry";
import type { ReportData } from "../report-data.js";

export function buildAreaReport(features: GeoFeature[]): ReportData {
  const rows: Record<string, unknown>[] = [];

  for (const f of features) {
    if (!f.geometry) continue;
    if (f.geometry.type !== "Polygon" && f.geometry.type !== "MultiPolygon") {
      continue;
    }
    const area = runGeometryOperation("area", { geometry: f.geometry });
    rows.push({
      feature_id: f.id ?? "",
      area_m2: round(area.value),
      name: f.properties?.name ?? "",
    });
  }

  return {
    title: "Area report",
    columns: ["feature_id", "name", "area_m2"],
    rows,
    summary: {
      parcelCount: rows.length,
      totalAreaM2: round(rows.reduce((s, r) => s + Number(r.area_m2 ?? 0), 0)),
    },
  };
}

export function buildParcelReport(features: GeoFeature[]): ReportData {
  const area = buildAreaReport(features);
  const rows = features
    .filter((f) => f.geometry?.type === "Polygon" || f.geometry?.type === "MultiPolygon")
    .map((f) => ({
      parcel_id: f.properties?.parcel_id ?? f.properties?.id ?? f.id ?? "",
      owner: f.properties?.owner ?? "",
      area_m2: f.properties?.area_m2 ?? "",
      land_use: f.properties?.land_use ?? "",
    }));

  return {
    title: "Parcel report",
    columns: ["parcel_id", "owner", "area_m2", "land_use"],
    rows,
    summary: area.summary,
  };
}

export function buildBearingReport(features: GeoFeature[]): ReportData {
  const rows: Record<string, unknown>[] = [];

  for (const f of features) {
    const geom = f.geometry;
    if (!geom || geom.type !== "LineString") continue;
    const coords = geom.coordinates;
    for (let i = 0; i < coords.length - 1; i += 1) {
      const from = coords[i]!;
      const to = coords[i + 1]!;
      const bearing = runGeometryOperation("bearing", { from, to });
      rows.push({
        feature_id: f.id ?? "",
        segment: i + 1,
        bearing_deg: round(bearing.value),
      });
    }
  }

  return {
    title: "Bearing report",
    columns: ["feature_id", "segment", "bearing_deg"],
    rows,
  };
}

function round(n: number): number {
  return Math.round(n * 1000) / 1000;
}
