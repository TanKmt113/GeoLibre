import type { CogoResult } from "@survey/cogo";
import type { ReportData } from "../report-data.js";

export function buildTraverseReport(result: CogoResult): ReportData {
  const pointRows =
    result.points?.map((p) => ({
      station: p.id ?? "",
      easting: round(p.easting),
      northing: round(p.northing),
      elevation: p.elevation ?? "",
    })) ?? [];

  const legRows =
    result.legs?.map((leg, i) => ({
      leg: i + 1,
      from: leg.fromId ?? `P${i}`,
      to: leg.toId ?? `P${i + 1}`,
      bearing_deg: round(leg.bearing),
      distance_m: round(leg.distance),
    })) ?? [];

  const rows = [
    ...pointRows.map((r) => ({ section: "point", ...r })),
    ...legRows.map((r) => ({ section: "leg", ...r })),
  ];

  const closure = result.metrics?.closureErrorM ?? 0;
  const perimeter = result.metrics?.perimeterM ?? 0;

  return {
    title: "Traverse report",
    columns: [
      "section",
      "station",
      "easting",
      "northing",
      "elevation",
      "leg",
      "from",
      "to",
      "bearing_deg",
      "distance_m",
    ],
    rows,
    summary: {
      closureErrorM: round(closure),
      perimeterM: round(perimeter),
      closureBearing: round(result.metrics?.closureBearing ?? 0),
      adjusted: result.metrics?.adjusted ?? 0,
    },
  };
}

function round(n: number): number {
  return Math.round(n * 1000) / 1000;
}
