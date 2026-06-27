import { useSurveyServices } from "@/core/providers";
import { useTerrainStore, type TerrainDerivative } from "@survey/core";
import { Button, Panel } from "@survey/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";

const DERIVATIVES: TerrainDerivative[] = [
  "none",
  "hillshade",
  "slope",
  "aspect",
  "contour",
];

export function TerrainDerivativePanel({ layerId }: { layerId: string }) {
  const { t } = useTranslation();
  const { terrain } = useSurveyServices();
  const model = useTerrainStore((s) =>
    Object.values(s.models).find((m) => m.layerId === layerId),
  );
  const setDerivative = useTerrainStore((s) => s.setDerivative);
  const [interval, setInterval] = useState(model?.contourInterval ?? 10);

  if (!model) return null;

  const onApply = (derivative: TerrainDerivative) => {
    terrain.setDerivative(model.id, derivative, { contourInterval: interval });
    setDerivative(layerId, derivative, interval);
  };

  return (
    <Panel title={t("terrain.derivative.title")} data-testid="terrain-derivative-panel">
      <div className="flex flex-col gap-2 p-2">
        {DERIVATIVES.map((kind) => (
          <Button
            key={kind}
            size="sm"
            variant={model.derivative === kind ? "primary" : "secondary"}
            onClick={() => onApply(kind)}
            data-testid={`terrain-derivative-${kind}`}
          >
            {t(`terrain.derivative.${kind}`)}
          </Button>
        ))}
        {model.derivative === "contour" ? (
          <label className="flex items-center gap-2 text-sm">
            <span>{t("terrain.derivative.interval")}</span>
            <input
              type="number"
              min={1}
              className="survey-input w-20"
              value={interval}
              onChange={(e) => setInterval(Number(e.target.value))}
            />
            <span className="text-[var(--survey-text-muted)]">m</span>
          </label>
        ) : null}
      </div>
    </Panel>
  );
}
