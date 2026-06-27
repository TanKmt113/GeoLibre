import type { MeasureType, SurveyMeasurement } from "@survey/core";

type TFn = (key: string, fallback?: string) => string;

function isDistanceRecord(
  value: SurveyMeasurement["value"],
): value is Record<string, number> & { groundM: number; gridM: number } {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof value.groundM === "number" &&
    typeof value.gridM === "number"
  );
}

/** Human-readable measurement value for UI (never raw JSON). */
export function formatMeasurementValue(
  type: MeasureType,
  value: SurveyMeasurement["value"],
  units: string,
  t: TFn,
): string {
  if (isDistanceRecord(value)) {
    return `${t("measure.ground", "Ground")} ${value.groundM.toFixed(3)} m · ${t("measure.grid", "Grid")} ${value.gridM.toFixed(3)} m`;
  }
  if (typeof value === "number") {
    const decimals =
      type === "area" || type === "area3d"
        ? 2
        : type === "bearing" || type === "bearing3d"
          ? 4
          : 3;
    return `${value.toFixed(decimals)} ${units}`;
  }
  if (typeof value === "object" && value !== null && "volumeM3" in value) {
    const v = value as Record<string, number>;
    return `${v.volumeM3?.toFixed(1) ?? "—"} m³ · cut ${v.cutM3?.toFixed(1) ?? "—"} · fill ${v.fillM3?.toFixed(1) ?? "—"}`;
  }
  if (typeof value.primary === "number") {
    return `${value.primary.toFixed(3)} ${units}`;
  }
  return Object.entries(value)
    .map(([k, v]) => `${k}: ${Number(v).toFixed(3)}`)
    .join(" · ");
}

export function formatMeasureTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function measureTypeLabel(type: MeasureType, t: TFn): string {
  const key = `measure.tool.${type}`;
  const translated = t(key);
  return translated === key ? type : translated;
}
