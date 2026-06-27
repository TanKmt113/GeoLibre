import { useSurveyServices } from "@/core/providers";
import { buildSymbolProperties } from "@survey/map";
import {
  createUpdateFeatureGeometryCommand,
  symbolRegistry,
  useFeatureStore,
  useNotificationStore,
  useProjectStore,
  useSelectionStore,
} from "@survey/core";
import { Button, FieldRow, Inspector, InspectorSection } from "@survey/ui";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

export function SymbolLibraryPanel() {
  const { t } = useTranslation();
  const { commands } = useSurveyServices();
  const addToast = useNotificationStore((s) => s.addToast);
  const allLayers = useProjectStore((s) => s.layers);
  const layers = useMemo(
    () => allLayers.filter((l) => l.type === "vector"),
    [allLayers],
  );
  const selectedIds = useSelectionStore((s) => s.selectedFeatureIds);
  const activeLayerId = useSelectionStore((s) => s.activeLayerId);

  const [symbolId, setSymbolId] = useState("boundary-stone");
  const [rotation, setRotation] = useState(0);
  const [scale, setScale] = useState(1);

  const symbols = useMemo(() => symbolRegistry.list(), []);
  const categories = useMemo(
    () => [...new Set(symbols.map((s) => s.category))],
    [symbols],
  );

  const applySymbol = async () => {
    const layerId = activeLayerId ?? layers[0]?.id;
    if (!layerId || selectedIds.length === 0) {
      addToast(t("symbols.noSelection", "Select point features first"), "warning");
      return;
    }

    for (const featureId of selectedIds) {
      const feature = useFeatureStore
        .getState()
        .getFeaturePage(layerId, 0, 10_000)
        .find((f) => f.id === featureId);
      if (!feature?.geometry || feature.geometry.type !== "Point") continue;

      const props = {
        ...feature.properties,
        ...buildSymbolProperties(symbolId, rotation, scale),
      };
      const next = { ...feature, properties: props };
      await commands.execute(
        createUpdateFeatureGeometryCommand(layerId, featureId, feature, next),
      );
    }
    addToast(t("symbols.applied", "Symbol applied"), "success");
  };

  return (
    <Inspector>
      <InspectorSection title={t("symbols.title", "Symbol library")}>
        {categories.map((cat) => (
          <div key={cat} className="mb-3">
            <div className="mb-1 text-xs font-medium uppercase text-[var(--survey-text-muted)]">
              {cat}
            </div>
            <div className="flex flex-wrap gap-1">
              {symbols
                .filter((s) => s.category === cat)
                .map((sym) => (
                  <button
                    key={sym.id}
                    type="button"
                    className={`rounded border px-2 py-1 text-lg ${
                      symbolId === sym.id
                        ? "border-[var(--survey-accent)] bg-[var(--survey-layer-active)]"
                        : "border-[var(--survey-border-subtle)]"
                    }`}
                    title={sym.name}
                    onClick={() => setSymbolId(sym.id)}
                    data-testid={`symbol-${sym.id}`}
                  >
                    {sym.glyph ?? "●"}
                  </button>
                ))}
            </div>
          </div>
        ))}
      </InspectorSection>

      <InspectorSection title={t("symbols.placement", "Placement")}>
        <FieldRow label={t("symbols.rotation", "Rotation (°)")}>
          <input
            type="range"
            className="survey-range w-full"
            min={0}
            max={360}
            value={rotation}
            onChange={(e) => setRotation(Number(e.target.value))}
          />
        </FieldRow>
        <FieldRow label={t("symbols.scale", "Scale")}>
          <input
            type="range"
            className="survey-range w-full"
            min={0.5}
            max={3}
            step={0.1}
            value={scale}
            onChange={(e) => setScale(Number(e.target.value))}
          />
        </FieldRow>
        <Button size="sm" variant="primary" onClick={() => void applySymbol()} data-testid="symbol-apply">
          {t("symbols.apply", "Apply to selection")}
        </Button>
      </InspectorSection>
    </Inspector>
  );
}
