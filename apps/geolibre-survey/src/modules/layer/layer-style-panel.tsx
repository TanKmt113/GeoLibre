import type { LayerNode, StyleDefinition } from "@survey/core";
import { useSurveyServices } from "@/core/providers";
import { createPatchLayerStyleCommand } from "@survey/core";
import { FieldRow, InspectorSection } from "@survey/ui";
import { useTranslation } from "react-i18next";

interface LayerStylePanelProps {
  layer: LayerNode;
}

export function LayerStylePanel({ layer }: LayerStylePanelProps) {
  const { t } = useTranslation();
  const { commands } = useSurveyServices();
  const style = (layer.metadata.style ?? {}) as StyleDefinition;

  const patch = (next: Partial<StyleDefinition>) => {
    const merged = { ...style, ...next };
    if (next.point) merged.point = { ...style.point!, ...next.point };
    if (next.line) merged.line = { ...style.line!, ...next.line };
    if (next.polygon) merged.polygon = { ...style.polygon!, ...next.polygon };
    void commands.execute(
      createPatchLayerStyleCommand(layer.id, merged, style as Record<string, unknown>),
    );
  };

  return (
    <InspectorSection title={t("layer.style.title", "Style")}>
      {style.point && (
        <>
          <FieldRow label={t("layer.style.color", "Color")}>
            <input
              type="color"
              className="h-7 w-10 cursor-pointer rounded border border-[var(--survey-border)] bg-transparent p-0.5"
              value={style.point.color}
              onChange={(e) => patch({ point: { ...style.point!, color: e.target.value } })}
            />
          </FieldRow>
          <FieldRow label={t("layer.style.radius", "Radius")}>
            <div className="flex items-center gap-2">
              <input
                type="range"
                className="survey-range flex-1"
                min={2}
                max={20}
                value={style.point.radius}
                onChange={(e) =>
                  patch({ point: { ...style.point!, radius: Number(e.target.value) } })
                }
              />
              <span className="w-6 text-right text-xs text-[var(--survey-text-muted)]">
                {style.point.radius}
              </span>
            </div>
          </FieldRow>
        </>
      )}
      {style.line && (
        <FieldRow label={t("layer.style.width", "Width")}>
          <input
            type="range"
            className="survey-range"
            min={1}
            max={10}
            value={style.line.width}
            onChange={(e) =>
              patch({ line: { ...style.line!, width: Number(e.target.value) } })
            }
          />
        </FieldRow>
      )}
      <FieldRow label={t("layer.style.opacity", "Opacity")}>
        <input
          type="range"
          className="survey-range"
          min={0}
          max={100}
          value={Math.round((style.point?.opacity ?? style.line?.opacity ?? 1) * 100)}
          onChange={(e) => {
            const opacity = Number(e.target.value) / 100;
            if (style.point) patch({ point: { ...style.point, opacity } });
            if (style.line) patch({ line: { ...style.line!, opacity } });
          }}
        />
      </FieldRow>
    </InspectorSection>
  );
}
