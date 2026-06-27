import { useSurveyServices } from "@/core/providers";
import { useNotificationStore, useProjectStore } from "@survey/core";
import type { RasterAnalysisRecipe } from "@survey/raster";
import { Button } from "@survey/ui";
import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

const RECIPES: Array<{
  id: string;
  operation: RasterAnalysisRecipe["operation"];
  bandIndices: number[];
}> = [
  { id: "ndvi", operation: "ndvi", bandIndices: [0, 1] },
  { id: "ndwi", operation: "ndwi", bandIndices: [0, 1] },
  { id: "ndbi", operation: "ndbi", bandIndices: [0, 1] },
];

export function RasterAnalysisPanel({
  onAnalysisComplete,
}: {
  onAnalysisComplete?: () => void;
}) {
  const { t } = useTranslation();
  const { raster } = useSurveyServices();
  const layers = useProjectStore((s) => s.layers);
  const addLayer = useProjectStore((s) => s.addLayer);
  const updateLayer = useProjectStore((s) => s.updateLayer);
  const addToast = useNotificationStore((s) => s.addToast);

  const cogLayers = useMemo(
    () => layers.filter((l) => l.type === "cog-raster"),
    [layers],
  );

  const [layerId, setLayerId] = useState("");
  const [expression, setExpression] = useState("band(1) - band(0)");
  const [busy, setBusy] = useState(false);

  const selected = cogLayers.find((l) => l.id === layerId) ?? cogLayers[0];
  const sourceId = (
    selected?.metadata as { cogSourceId?: string } | undefined
  )?.cogSourceId;

  const runRecipe = useCallback(
    async (recipe: (typeof RECIPES)[number]) => {
      if (!sourceId || !selected) return;
      setBusy(true);
      try {
        const outputId = await raster.applyRecipe(sourceId, {
          id: recipe.id,
          name: recipe.id.toUpperCase(),
          operation: recipe.operation,
          bandIndices: recipe.bandIndices,
        });
        const meta = raster.getSource(outputId);
        const outLayerId = addLayer("cog-raster", `${selected.name} · ${recipe.id}`);
        updateLayer(outLayerId, {
          metadata: {
            cogSourceId: outputId,
            parentLayerId: selected.id,
            analysisRecipe: recipe.id,
            bounds: meta?.bounds,
            bands: meta?.bands,
            width: meta?.width,
            height: meta?.height,
          },
        });
        addToast(t("raster.analysis.done", { name: recipe.id }), "success");
        onAnalysisComplete?.();
      } catch (e) {
        addToast(
          e instanceof Error ? e.message : t("raster.analysis.failed"),
          "error",
        );
      } finally {
        setBusy(false);
      }
    },
    [sourceId, selected, raster, addLayer, updateLayer, addToast, t, onAnalysisComplete],
  );

  const runExpression = useCallback(async () => {
    if (!sourceId || !selected) return;
    setBusy(true);
    try {
      const outputId = await raster.evaluateExpression(sourceId, expression);
      const meta = raster.getSource(outputId);
      const outLayerId = addLayer("cog-raster", `${selected.name} · calc`);
      updateLayer(outLayerId, {
        metadata: {
          cogSourceId: outputId,
          parentLayerId: selected.id,
          expression,
          bounds: meta?.bounds,
          bands: meta?.bands,
          width: meta?.width,
          height: meta?.height,
        },
      });
      addToast(t("raster.analysis.exprDone"), "success");
      onAnalysisComplete?.();
    } catch (e) {
      addToast(
        e instanceof Error ? e.message : t("raster.analysis.failed"),
        "error",
      );
    } finally {
      setBusy(false);
    }
  }, [
    sourceId,
    selected,
    raster,
    expression,
    addLayer,
    updateLayer,
    addToast,
    t,
    onAnalysisComplete,
  ]);

  if (cogLayers.length === 0) {
    return (
      <p className="text-sm text-[var(--survey-text-muted)]">
        {t("raster.analysis.noLayers")}
      </p>
    );
  }

  return (
    <div className="space-y-4" data-testid="raster-analysis-panel">
      <label className="block text-xs text-[var(--survey-text-muted)]">
        {t("raster.analysis.layer")}
        <select
          className="mt-1 w-full rounded border border-[var(--survey-border)] bg-[var(--survey-surface)] px-2 py-1 text-sm"
          value={selected?.id ?? ""}
          onChange={(e) => setLayerId(e.target.value)}
          data-testid="raster-analysis-layer"
        >
          {cogLayers.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
      </label>

      <div className="flex flex-wrap gap-2">
        {RECIPES.map((recipe) => (
          <Button
            key={recipe.id}
            size="sm"
            disabled={busy || !sourceId}
            onClick={() => void runRecipe(recipe)}
            data-testid={`raster-recipe-${recipe.id}`}
          >
            {recipe.id.toUpperCase()}
          </Button>
        ))}
      </div>

      <div className="space-y-2">
        <label className="block text-xs text-[var(--survey-text-muted)]">
          {t("raster.analysis.expression")}
        </label>
        <input
          className="w-full rounded border border-[var(--survey-border)] bg-[var(--survey-surface)] px-2 py-1 font-mono text-sm"
          value={expression}
          onChange={(e) => setExpression(e.target.value)}
          data-testid="raster-expression-input"
        />
        <Button size="sm" disabled={busy || !sourceId} onClick={() => void runExpression()}>
          {t("raster.analysis.runExpression")}
        </Button>
      </div>
    </div>
  );
}
