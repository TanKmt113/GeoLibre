import { MeasurementHistoryPanel } from "@/modules/survey/measurement-history-panel";
import { MeasureToolbar } from "@/modules/survey/measure-toolbar";

/** Embedded measure UI in the right dock (distance, area, bearing, profile). */
export function SurveyShell() {
  return (
    <div className="shrink-0 border-t border-[var(--survey-border-subtle)]">
      <MeasureToolbar />
      <MeasurementHistoryPanel />
    </div>
  );
}
