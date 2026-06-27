import { useSurveyServices } from "@/core/providers";
import {
  useMeasurementStore,
  useProjectStore,
} from "@survey/core";
import {
  useMeasure3dSessionStore,
  type Measure3DTool,
} from "@survey/measure3d";
import { Button } from "@survey/ui";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";

const TOOLS: Measure3DTool[] = ["distance", "area", "height", "bearing"];

function minPoints(tool: Measure3DTool): number {
  if (tool === "area") return 3;
  return 2;
}

export function Measure3dToolbar() {
  const { t } = useTranslation();
  const { measure3d } = useSurveyServices();
  const layers = useProjectStore((s) => s.layers);
  const crs =
    layers.find((l) => l.metadata?.crs)?.metadata?.crs?.toString() ?? "EPSG:4326";

  const activeTool = useMeasure3dSessionStore((s) => s.activeTool);
  const points = useMeasure3dSessionStore((s) => s.points);
  const setActiveTool = useMeasure3dSessionStore((s) => s.setActiveTool);
  const clearPoints = useMeasure3dSessionStore((s) => s.clearPoints);
  const reset = useMeasure3dSessionStore((s) => s.reset);
  const addMeasurement = useMeasurementStore((s) => s.addMeasurement);

  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selectTool = (tool: Measure3DTool) => {
    setError(null);
    setResult(null);
    setActiveTool(tool);
    measure3d.setActiveTool(tool);
  };

  const runCompute = useCallback(async () => {
    setError(null);
    if (!activeTool) return;
    if (points.length < minPoints(activeTool)) {
      setError(t("measure3d.needMorePoints"));
      return;
    }
    measure3d.clearPoints();
    for (const pt of points) measure3d.addPoint(pt);
    const out = await measure3d.compute();
    if (!out) {
      setError(t("measure3d.computeFailed"));
      return;
    }
    const typeMap: Record<Measure3DTool, import("@survey/core").MeasureType> = {
      distance: "distance3d",
      area: "area3d",
      height: "height3d",
      volume: "volume3d",
      cut: "cut",
      fill: "fill",
      profile: "profile3d",
      crossSection: "crossSection",
      bearing: "bearing3d",
    };
    addMeasurement({
      id: out.id,
      type: typeMap[out.tool],
      value: out.value,
      units: out.unit,
      crs: String(crs),
      timestamp: out.createdAt,
      dimension: "3d",
      positions3d: out.positions,
      bearingDeg: out.tool === "bearing" ? out.value : undefined,
      elevationDeltaM:
        out.tool === "height" && out.positions.length >= 2
          ? out.positions[1]![2] - out.positions[0]![2]
          : undefined,
    });
    setResult(`${out.value.toFixed(3)} ${out.unit}`);
    measure3d.clearPoints();
    clearPoints();
  }, [activeTool, points, measure3d, addMeasurement, crs, clearPoints, t]);

  return (
    <div className="flex flex-col gap-3" data-testid="measure3d-toolbar">
      <div className="flex flex-wrap gap-1">
        {TOOLS.map((tool) => (
          <Button
            key={tool}
            size="sm"
            variant={activeTool === tool ? "primary" : "secondary"}
            onClick={() => selectTool(tool)}
            data-testid={`measure3d-tool-${tool}`}
          >
            {t(`measure3d.tool.${tool}`)}
          </Button>
        ))}
      </div>
      <p className="text-xs text-[var(--survey-text-muted)]">
        {t("measure3d.clickHint", { count: points.length })}
      </p>
      <div className="flex gap-2">
        <Button size="sm" onClick={() => void runCompute()} disabled={!activeTool}>
          {t("measure3d.compute")}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            reset();
            measure3d.setActiveTool(null);
            setResult(null);
            setError(null);
          }}
        >
          {t("measure.clear")}
        </Button>
      </div>
      {result ? (
        <p className="font-mono text-sm text-[var(--survey-text)]">{result}</p>
      ) : null}
      {error ? (
        <p className="text-sm text-[var(--survey-danger)]">{error}</p>
      ) : null}
    </div>
  );
}
