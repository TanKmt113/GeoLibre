import { useMeasurementStore } from "@survey/core";
import { SectionTitle } from "@survey/ui";
import { useTranslation } from "react-i18next";
import {
  formatMeasurementValue,
  formatMeasureTime,
  measureTypeLabel,
} from "./measure-display";

export function MeasurementHistoryPanel() {
  const { t } = useTranslation();
  const measurements = useMeasurementStore((s) => s.measurements);
  const clearMeasurements = useMeasurementStore((s) => s.clearMeasurements);
  const removeMeasurement = useMeasurementStore((s) => s.removeMeasurement);

  return (
    <section className="border-t border-[var(--survey-border)] pt-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <SectionTitle>{t("measure.history", "Measurement history")}</SectionTitle>
        {measurements.length > 0 ? (
          <button
            type="button"
            className="text-xs text-[var(--survey-accent)] hover:underline"
            onClick={() => clearMeasurements()}
          >
            {t("measure.clearAll", "Clear all")}
          </button>
        ) : null}
      </div>

      {!measurements.length ? (
        <p className="text-xs text-[var(--survey-text-muted)]">
          {t("measure.historyEmpty", "No measurements this session")}
        </p>
      ) : (
        <ul className="max-h-48 space-y-2 overflow-y-auto pr-1" data-testid="measure-history">
          {measurements.map((m) => (
            <li
              key={m.id}
              className="group rounded-md border border-[var(--survey-border-subtle)] bg-[var(--survey-panel-header)]/40 px-3 py-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--survey-text)]">
                      {measureTypeLabel(m.type, t)}
                    </span>
                    <time className="shrink-0 text-[10px] text-[var(--survey-text-muted)]">
                      {formatMeasureTime(m.timestamp)}
                    </time>
                  </div>
                  <p className="mt-1 break-words font-mono text-sm leading-snug text-[var(--survey-text)]">
                    {formatMeasurementValue(m.type, m.value, m.units, t)}
                  </p>
                  {m.dimension === "3d" && m.positions3d?.length ? (
                    <p className="mt-0.5 text-[10px] text-[var(--survey-text-muted)]">
                      {t("measure3d.historyPoints", { count: m.positions3d.length })}
                      {m.cutM3 != null
                        ? ` · ${t("measure3d.cut")} ${m.cutM3.toFixed(1)} m³`
                        : ""}
                      {m.fillM3 != null
                        ? ` · ${t("measure3d.fill")} ${m.fillM3.toFixed(1)} m³`
                        : ""}
                    </p>
                  ) : null}
                </div>
                <button
                  type="button"
                  className="shrink-0 rounded px-1 text-sm leading-none text-[var(--survey-text-muted)] opacity-60 hover:bg-[var(--survey-border-subtle)] hover:opacity-100"
                  onClick={() => removeMeasurement(m.id)}
                  aria-label={t("measure.remove", "Remove")}
                >
                  ×
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
