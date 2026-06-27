import { useSelectionStore } from "@survey/core";
import { ButtonGroup, ButtonGroupItem } from "@survey/ui";
import { useTranslation } from "react-i18next";

export function SelectionToolbar() {
  const { t } = useTranslation();
  const mode = useSelectionStore((s) => s.mode);
  const setMode = useSelectionStore((s) => s.setMode);
  const clearSelection = useSelectionStore((s) => s.clearSelection);
  const count = useSelectionStore((s) => s.selectedFeatureIds.length);

  return (
    <div className="flex items-center gap-2" data-testid="selection-toolbar">
      <ButtonGroup>
        <ButtonGroupItem active={mode === "single"} onClick={() => setMode("single")}>
          {t("selection.single", "Select")}
        </ButtonGroupItem>
        <ButtonGroupItem active={mode === "multi"} onClick={() => setMode("multi")}>
          {t("selection.multi", "Multi")}
        </ButtonGroupItem>
        <ButtonGroupItem active={mode === "box"} onClick={() => setMode("box")}>
          {t("selection.box", "Box")}
        </ButtonGroupItem>
      </ButtonGroup>
      <span className="hidden text-[10px] text-[var(--survey-text-muted)] lg:inline">
        {t("selection.hint")}
      </span>
      {count > 0 && (
        <button
          type="button"
          className="text-xs text-[var(--survey-primary)] hover:underline"
          onClick={clearSelection}
        >
          {t("selection.clear", "Clear")} ({count})
        </button>
      )}
    </div>
  );
}
