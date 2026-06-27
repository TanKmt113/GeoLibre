import { useEditorStore, type SnapMode } from "@survey/core";
import { FieldRow, InspectorSection } from "@survey/ui";
import { useTranslation } from "react-i18next";

const MODES: SnapMode[] = [
  "vertex",
  "endpoint",
  "midpoint",
  "edge",
  "intersection",
  "grid",
  "angle",
  "distance",
];

export function SnapSettings() {
  const { t } = useTranslation();
  const snapEnabled = useEditorStore((s) => s.snapEnabled);
  const snapModes = useEditorStore((s) => s.snapModes);
  const snapToleranceM = useEditorStore((s) => s.snapToleranceM);
  const setSnapEnabled = useEditorStore((s) => s.setSnapEnabled);
  const toggleSnapMode = useEditorStore((s) => s.toggleSnapMode);
  const setSnapToleranceM = useEditorStore((s) => s.setSnapToleranceM);

  return (
    <InspectorSection title={t("snap.title", "Object snap")}>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={snapEnabled}
          onChange={(e) => setSnapEnabled(e.target.checked)}
          data-testid="snap-enabled"
        />
        {t("snap.enabled", "Enable snap")}
      </label>

      <FieldRow label={t("snap.tolerance", "Tolerance (m)")}>
        <input
          type="number"
          min={0.1}
          step={0.1}
          className="w-full rounded border px-2 py-1 text-sm"
          value={snapToleranceM}
          onChange={(e) => setSnapToleranceM(Number(e.target.value))}
        />
      </FieldRow>

      <div className="mt-2 flex flex-wrap gap-1">
        {MODES.map((mode) => (
          <button
            key={mode}
            type="button"
            className={`rounded border px-2 py-0.5 text-xs ${
              snapModes.includes(mode)
                ? "border-[var(--survey-accent)] bg-[var(--survey-accent)]/10"
                : "border-[var(--survey-border-subtle)]"
            }`}
            onClick={() => toggleSnapMode(mode)}
            data-testid={`snap-mode-${mode}`}
          >
            {t(`snap.mode.${mode}`, mode)}
          </button>
        ))}
      </div>
    </InspectorSection>
  );
}
