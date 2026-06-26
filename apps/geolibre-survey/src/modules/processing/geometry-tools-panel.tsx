import { useSurveyServices } from "@/core/providers";
import { useAppStore, useFeatureStore, useProjectStore } from "@survey/core";
import type { GeometryOp, MeasurementResult } from "@survey/geometry";
import { Button, FieldRow, Inspector, InspectorSection } from "@survey/ui";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

const OPS: GeometryOp[] = [
  "distance",
  "area",
  "buffer",
  "centroid",
  "bearing",
  "nearestPoint",
];

function collectLayerFeatures(layerId: string) {
  return useFeatureStore.getState().getFeaturePage(layerId, 0, 10_000);
}

function firstPointCoords(
  features: ReturnType<typeof collectLayerFeatures>,
): [number, number][] {
  const out: [number, number][] = [];
  for (const f of features) {
    if (f.geometry?.type === "Point") {
      out.push(f.geometry.coordinates as [number, number]);
    }
  }
  return out;
}

function firstPolygon(
  features: ReturnType<typeof collectLayerFeatures>,
): GeoJSON.Polygon | GeoJSON.MultiPolygon | null {
  for (const f of features) {
    if (
      f.geometry?.type === "Polygon" ||
      f.geometry?.type === "MultiPolygon"
    ) {
      return f.geometry;
    }
  }
  return null;
}

export function GeometryToolsPanel() {
  const { t } = useTranslation();
  const { geometry } = useSurveyServices();
  const allLayers = useProjectStore((s) => s.layers);
  const layers = useMemo(
    () => allLayers.filter((l) => l.type === "vector"),
    [allLayers],
  );
  const pointer = useAppStore((s) => s.pointerCoords);
  const [layerId, setLayerId] = useState("");
  const [op, setOp] = useState<GeometryOp>("distance");
  const [bufferKm, setBufferKm] = useState(1);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<MeasurementResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selectedLayer = useMemo(
    () => layers.find((l) => l.id === layerId),
    [layers, layerId],
  );

  const run = async () => {
    if (!layerId) return;
    setRunning(true);
    setError(null);
    setResult(null);
    try {
      const features = collectLayerFeatures(layerId);
      let out: MeasurementResult;

      if (op === "distance") {
        const pts = firstPointCoords(features);
        const from = pts[0] ?? pointer ?? [0, 0];
        const to = pts[1] ?? (pointer ? [pointer[0] + 0.01, pointer[1] + 0.01] : [0.01, 0.01]);
        out = await geometry.runOp("distance", {
          from,
          to,
          units: "kilometers",
        });
      } else if (op === "area") {
        const poly = firstPolygon(features);
        if (!poly) throw new Error(t("geometry.noPolygon", "No polygon features in layer"));
        out = await geometry.runOp("area", { geometry: poly });
      } else if (op === "buffer") {
        const geom = features.find((f) => f.geometry)?.geometry;
        if (!geom) throw new Error(t("geometry.noGeometry", "No geometry in layer"));
        out = await geometry.runOp("buffer", {
          geometry: geom,
          distance: bufferKm,
          units: "kilometers",
        });
      } else if (op === "centroid") {
        const geom = features.find((f) => f.geometry)?.geometry;
        if (!geom) throw new Error(t("geometry.noGeometry", "No geometry in layer"));
        out = await geometry.runOp("centroid", { geometry: geom });
      } else if (op === "bearing") {
        const pts = firstPointCoords(features);
        const from = pts[0] ?? pointer ?? [0, 0];
        const to = pts[1] ?? (pointer ? [pointer[0] + 0.01, pointer[1] + 0.01] : [0.01, 0.01]);
        out = await geometry.runOp("bearing", { from, to });
      } else {
        const pts = firstPointCoords(features);
        const target = pts[0] ?? pointer;
        if (!target) throw new Error(t("geometry.noPoint", "No point to measure from"));
        out = await geometry.runOp("nearestPoint", {
          point: target,
          features: features.map((f) => ({
            type: "Feature",
            properties: f.properties,
            geometry: f.geometry,
          })) as GeoJSON.Feature[],
        });
      }

      setResult(out);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setRunning(false);
    }
  };

  return (
    <Inspector title={t("geometry.panelTitle", "Geometry tools")}>
      <InspectorSection title={t("geometry.inputs", "Inputs")}>
        <FieldRow label={t("geometry.layer", "Layer")}>
          <select
            className="survey-select w-full"
            value={layerId}
            onChange={(e) => setLayerId(e.target.value)}
            data-testid="geometry-layer"
          >
            <option value="">{t("geometry.pickLayer", "Select layer…")}</option>
            {layers.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </FieldRow>
        <FieldRow label={t("geometry.operation", "Operation")}>
          <select
            className="survey-select w-full"
            value={op}
            onChange={(e) => setOp(e.target.value as GeometryOp)}
            data-testid="geometry-op"
          >
            {OPS.map((id) => (
              <option key={id} value={id}>
                {t(`geometry.ops.${id}`, id)}
              </option>
            ))}
          </select>
        </FieldRow>
        {op === "buffer" ? (
          <FieldRow label={t("geometry.bufferDistance", "Distance (km)")}>
            <input
              type="number"
              min={0.001}
              step={0.1}
              className="survey-input w-full"
              value={bufferKm}
              onChange={(e) => setBufferKm(Number(e.target.value))}
              data-testid="geometry-buffer-km"
            />
          </FieldRow>
        ) : null}
        <Button
          size="sm"
          disabled={!layerId || running}
          onClick={() => void run()}
          data-testid="geometry-run"
        >
          {running ? t("geometry.running", "Running…") : t("geometry.run", "Run")}
        </Button>
      </InspectorSection>
      {selectedLayer ? (
        <InspectorSection title={t("geometry.result", "Result")}>
          {error ? (
            <p className="text-sm text-red-600" data-testid="geometry-error">
              {error}
            </p>
          ) : null}
          {result ? (
            <p className="text-sm" data-testid="geometry-result">
              {result.label ??
                `${result.value.toFixed(4)} ${result.units}`}
            </p>
          ) : (
            <p className="text-sm text-[var(--survey-muted)]">
              {t("geometry.noResult", "Run an operation to see results")}
            </p>
          )}
        </InspectorSection>
      ) : null}
    </Inspector>
  );
}
