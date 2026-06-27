import { useSurveyServices } from "@/core/providers";
import {
  useMeasureSessionStore,
  useMeasurementStore,
  useProjectStore,
} from "@survey/core";
import type { MeasurementResult } from "@survey/geometry";
import { Button } from "@survey/ui";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
  formatVn2000Pair,
  gridDistanceMeters,
  projectDefaultCrs,
} from "./measure-format";
import { ProfileChart, buildProfileStations } from "./profile-chart";

type MeasureTool = "distance" | "area" | "bearing" | "profile";

const TOOLS: MeasureTool[] = ["distance", "area", "bearing", "profile"];

function minPoints(tool: MeasureTool): number {
  if (tool === "area") return 3;
  return 2;
}

function MeasureResultCard({
  children,
  title,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="mt-3 rounded-md border border-[var(--survey-border)] bg-[var(--survey-panel-header)]/50 p-3">
      <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[var(--survey-text-muted)]">
        {title}
      </div>
      {children}
    </div>
  );
}

export function MeasureToolbar() {
  const { t } = useTranslation();
  const { geometry, coords } = useSurveyServices();
  const layers = useProjectStore((s) => s.layers);
  const crs = useMemo(() => projectDefaultCrs(layers), [layers]);

  const activeTool = useMeasureSessionStore((s) => s.activeTool);
  const points = useMeasureSessionStore((s) => s.points);
  const setActiveTool = useMeasureSessionStore((s) => s.setActiveTool);
  const clearPoints = useMeasureSessionStore((s) => s.clearPoints);
  const reset = useMeasureSessionStore((s) => s.reset);
  const addMeasurement = useMeasurementStore((s) => s.addMeasurement);

  const [result, setResult] = useState<MeasurementResult | null>(null);
  const [gridM, setGridM] = useState<number | null>(null);
  const [groundM, setGroundM] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const lastPersisted = useRef(0);

  const persist = useCallback(
    (
      type: MeasureTool,
      out: MeasurementResult,
      geometryShape?: GeoJSON.Geometry,
      extras?: Record<string, number>,
    ) => {
      addMeasurement({
        id: crypto.randomUUID(),
        type,
        value: extras ? { ...extras, primary: out.value } : out.value,
        units: out.units,
        geometry: geometryShape ?? out.geometry,
        crs,
        timestamp: Date.now(),
        layerId: useProjectStore.getState().layers.find((l) => l.type === "vector")?.id,
      });
    },
    [addMeasurement, crs],
  );

  const runMeasure = useCallback(
    async (tool: MeasureTool, pts: [number, number][]) => {
      setError(null);
      setResult(null);
      setGridM(null);
      setGroundM(null);

      if (pts.length < minPoints(tool)) return;

      try {
        if (tool === "distance" && pts.length >= 2) {
          const from = pts[0]!;
          const to = pts[1]!;
          const out = await geometry.runOp("distance", {
            from,
            to,
            units: "meters",
          });
          const grid = gridDistanceMeters(from, to, coords.transformer.transform, crs);
          setResult(out);
          setGroundM(out.value);
          setGridM(grid);
          if (pts.length === 2 && lastPersisted.current !== 2) {
            persist(tool, out, out.geometry, { groundM: out.value, gridM: grid });
            lastPersisted.current = 2;
          }
          return;
        }

        if (tool === "bearing" && pts.length >= 2) {
          const out = await geometry.runOp("bearing", { from: pts[0]!, to: pts[1]! });
          setResult(out);
          if (pts.length === 2 && lastPersisted.current !== 2) {
            persist(tool, out, out.geometry);
            lastPersisted.current = 2;
          }
          return;
        }

        if (tool === "area" && pts.length >= 3) {
          const ring = [...pts, pts[0]!];
          const polygon: GeoJSON.Polygon = { type: "Polygon", coordinates: [ring] };
          const out = await geometry.runOp("area", { geometry: polygon, units: "meters" });
          setResult(out);
          if (pts.length !== lastPersisted.current) {
            persist(tool, out, polygon);
            lastPersisted.current = pts.length;
          }
          return;
        }

        if (tool === "profile" && pts.length >= 2) {
          const out = await geometry.runOp("distance", {
            from: pts[0]!,
            to: pts[pts.length - 1]!,
            units: "meters",
          });
          setResult(out);
          if (pts.length !== lastPersisted.current) {
            persist(
              "profile",
              out,
              { type: "LineString", coordinates: pts },
            );
            lastPersisted.current = pts.length;
          }
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      }
    },
    [geometry, coords.transformer.transform, crs, persist],
  );

  useEffect(() => {
    if (!activeTool) {
      lastPersisted.current = 0;
      return;
    }
    void runMeasure(activeTool, points);
  }, [activeTool, points, runMeasure]);

  const profileStations = useMemo(
    () => (activeTool === "profile" ? buildProfileStations(points) : []),
    [activeTool, points],
  );

  const coordHint =
    points[0] != null
      ? formatVn2000Pair(points[0][0], points[0][1], coords.transformer.transform, crs)
      : null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5">
        {TOOLS.map((tool) => (
          <Button
            key={tool}
            size="sm"
            variant={activeTool === tool ? "primary" : "secondary"}
            onClick={() => setActiveTool(activeTool === tool ? null : tool)}
            data-testid={`measure-tool-${tool}`}
          >
            {t(`measure.tool.${tool}`, tool)}
          </Button>
        ))}
      </div>

      <div className="flex flex-wrap gap-1.5 border-t border-[var(--survey-border-subtle)] pt-2">
        <Button size="sm" variant="ghost" onClick={() => clearPoints()}>
          {t("measure.clear", "Clear")}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => reset()}>
          {t("measure.stop", "Stop")}
        </Button>
      </div>

      {activeTool ? (
        <p className="text-xs leading-relaxed text-[var(--survey-text-muted)]">
          {t("measure.hint", "Click the map to add points ({{tool}})", {
            tool: t(`measure.tool.${activeTool}`, activeTool),
          })}
          <span className="mx-1 text-[var(--survey-border)]">|</span>
          {t("measure.points", "{{count}} point(s)", { count: points.length })}
          {coordHint ? (
            <>
              <span className="mx-1 text-[var(--survey-border)]">|</span>
              <span className="font-mono text-[11px]">{coordHint}</span>
            </>
          ) : null}
        </p>
      ) : (
        <p className="text-xs text-[var(--survey-text-muted)]">
          {t("measure.pickTool", "Choose a measure tool, then click the map.")}
        </p>
      )}

      {activeTool && points.length < minPoints(activeTool) ? (
        <p className="text-xs text-[var(--survey-text-muted)]">
          {t("measure.needMorePoints", "Add {{n}} more point(s) to compute.", {
            n: minPoints(activeTool) - points.length,
          })}
        </p>
      ) : null}

      {error ? <p className="text-xs text-red-600">{error}</p> : null}

      {result && activeTool === "distance" ? (
        <MeasureResultCard title={t("measure.result", "Result")}>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
            <dt className="text-[var(--survey-text-muted)]">{t("measure.ground", "Ground")}</dt>
            <dd className="text-right font-mono tabular-nums">{groundM?.toFixed(3)} m</dd>
            <dt className="text-[var(--survey-text-muted)]">{t("measure.grid", "Grid")}</dt>
            <dd className="text-right font-mono tabular-nums">{gridM?.toFixed(3)} m</dd>
          </dl>
        </MeasureResultCard>
      ) : null}

      {result && activeTool === "bearing" ? (
        <MeasureResultCard title={t("measure.result", "Result")}>
          <p className="text-right font-mono text-lg tabular-nums">
            {result.value.toFixed(4)}°
          </p>
        </MeasureResultCard>
      ) : null}

      {result && activeTool === "area" ? (
        <MeasureResultCard title={t("measure.result", "Result")}>
          <p className="text-right font-mono text-lg tabular-nums">
            {result.value.toFixed(2)} {result.units}
          </p>
        </MeasureResultCard>
      ) : null}

      {activeTool === "profile" ? <ProfileChart stations={profileStations} /> : null}
    </div>
  );
}
