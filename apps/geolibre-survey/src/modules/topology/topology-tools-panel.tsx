import { useSurveyServices } from "@/core/providers";
import {
  createAddLayerCommand,
  useFeatureStore,
  useNotificationStore,
  useProjectStore,
} from "@survey/core";
import type { TopologyOp, TopologyResult } from "@survey/topology";
import { buildCadStyle } from "@survey/cad";
import { Button, FieldRow, Inspector, InspectorSection } from "@survey/ui";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

const OPS: TopologyOp[] = [
  "union",
  "difference",
  "intersection",
  "buffer",
  "split",
  "merge",
  "validate",
  "repair",
];

function collectLayerFeatures(layerId: string) {
  return useFeatureStore.getState().getFeaturePage(layerId, 0, 10_000);
}

function toGeoFeature(f: ReturnType<typeof collectLayerFeatures>[number]): GeoJSON.Feature {
  return {
    type: "Feature",
    id: f.id,
    properties: f.properties,
    geometry: f.geometry ?? undefined,
  };
}

function boundsFromFeatures(
  features: Array<{ geometry?: GeoJSON.Geometry | null }>,
): [number, number, number, number] | undefined {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const visit = (coords: unknown): void => {
    if (!Array.isArray(coords)) return;
    if (typeof coords[0] === "number" && typeof coords[1] === "number") {
      minX = Math.min(minX, coords[0]);
      minY = Math.min(minY, coords[1]);
      maxX = Math.max(maxX, coords[0]);
      maxY = Math.max(maxY, coords[1]);
      return;
    }
    for (const c of coords) visit(c);
  };
  for (const f of features) visit(f.geometry?.coordinates);
  if (!Number.isFinite(minX)) return undefined;
  return [minX, minY, maxX, maxY];
}

function primaryGeometryType(features: GeoJSON.Feature[]): string {
  const t = features.find((f) => f.geometry)?.geometry?.type;
  if (t === "Polygon" || t === "MultiPolygon") return "Polygon";
  if (t === "LineString" || t === "MultiLineString") return "LineString";
  return "Point";
}

export function TopologyToolsPanel() {
  const { t } = useTranslation();
  const { topology, commands } = useSurveyServices();
  const addToast = useNotificationStore((s) => s.addToast);
  const allLayers = useProjectStore((s) => s.layers);
  const layers = useMemo(
    () => allLayers.filter((l) => l.type === "vector"),
    [allLayers],
  );

  const [layerId, setLayerId] = useState("");
  const [secondLayerId, setSecondLayerId] = useState("");
  const [op, setOp] = useState<TopologyOp>("union");
  const [bufferM, setBufferM] = useState(10);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<TopologyResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const needsSecond = op === "difference" || op === "intersection";
  const isValidate = op === "validate";

  const buildInput = (): Record<string, unknown> => {
    const features = collectLayerFeatures(layerId).map(toGeoFeature);
    if (!features.length) throw new Error(t("topology.noFeatures", "No features in layer"));

    if (op === "union" || op === "merge" || op === "validate") {
      return { features };
    }
    if (op === "buffer") {
      const feature = features[0];
      if (!feature) throw new Error(t("topology.noFeatures", "No features in layer"));
      return { feature, distance: bufferM, units: "meters" };
    }
    if (op === "repair") {
      const feature = features[0];
      if (!feature) throw new Error(t("topology.noFeatures", "No features in layer"));
      return { feature, strategy: "buffer-zero" };
    }
    if (op === "split") {
      const polygon = features.find(
        (f) => f.geometry?.type === "Polygon" || f.geometry?.type === "MultiPolygon",
      );
      if (!polygon?.geometry || polygon.geometry.type !== "Polygon") {
        throw new Error(t("topology.noPolygon", "Select a layer with a polygon"));
      }
      const ring = polygon.geometry.coordinates[0];
      if (!ring || ring.length < 4) throw new Error(t("topology.noPolygon", "Invalid polygon ring"));
      const [x0, y0] = ring[0] as [number, number];
      const [x1, y1] = ring[Math.floor(ring.length / 2)] as [number, number];
      const cutter: GeoJSON.LineString = {
        type: "LineString",
        coordinates: [
          [x0, y0],
          [x1, y1],
        ],
      };
      return { polygon, cutter };
    }

    const second = collectLayerFeatures(secondLayerId || layerId).map(toGeoFeature);
    const a = features[0];
    const b = second[0] ?? features[1];
    if (!a || !b) throw new Error(t("topology.needTwo", "Need two features for this operation"));
    return { a, b };
  };

  const run = async () => {
    if (!layerId) return;
    setRunning(true);
    setError(null);
    setResult(null);
    try {
      const input = buildInput();
      const out = await topology.run(op, input);
      setResult(out);
      if (out.validation && !out.validation.valid) {
        addToast(t("topology.invalid", "Topology validation found issues"), "warning");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setRunning(false);
    }
  };

  const applyToMap = async () => {
    if (!result?.features.length || isValidate) return;
    const layerIdOut = crypto.randomUUID();
    const stored = result.features.map((f) => ({
      id: crypto.randomUUID(),
      type: "Feature" as const,
      layerId: layerIdOut,
      geometry: f.geometry ?? null,
      properties: { ...f.properties, topologyOp: op },
    }));
    const geomType = primaryGeometryType(result.features);
    useFeatureStore.getState().setLayerData(layerIdOut, stored);
    await commands.execute(
      createAddLayerCommand({
        id: layerIdOut,
        type: "vector",
        name: t("topology.resultLayer", "Topology {{op}}", { op }),
        visible: true,
        opacity: 1,
        parentId: null,
        order: useProjectStore.getState().layers.length,
        metadata: {
          geometryType: geomType,
          style: buildCadStyle(geomType as "Point" | "LineString" | "Polygon", 3),
          stats: {
            featureCount: stored.length,
            bounds: boundsFromFeatures(stored),
          },
        },
      }),
    );
    addToast(t("topology.applied", "Topology result added to map"), "success");
  };

  return (
    <Inspector>
      <InspectorSection title={t("topology.title", "Topology tools")}>
        <FieldRow label={t("topology.layer", "Layer")}>
          <select
            className="w-full rounded border px-2 py-1 text-sm"
            value={layerId}
            onChange={(e) => setLayerId(e.target.value)}
            data-testid="topology-layer"
          >
            <option value="">{t("topology.pickLayer", "Select layer…")}</option>
            {layers.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </FieldRow>

        <FieldRow label={t("topology.operation", "Operation")}>
          <select
            className="w-full rounded border px-2 py-1 text-sm"
            value={op}
            onChange={(e) => setOp(e.target.value as TopologyOp)}
            data-testid="topology-op"
          >
            {OPS.map((o) => (
              <option key={o} value={o}>
                {t(`topology.op.${o}`, o)}
              </option>
            ))}
          </select>
        </FieldRow>

        {needsSecond ? (
          <FieldRow label={t("topology.secondLayer", "Second layer")}>
            <select
              className="w-full rounded border px-2 py-1 text-sm"
              value={secondLayerId}
              onChange={(e) => setSecondLayerId(e.target.value)}
            >
              <option value="">{t("topology.sameLayer", "Same layer (2nd feature)")}</option>
              {layers.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </FieldRow>
        ) : null}

        {op === "buffer" ? (
          <FieldRow label={t("topology.bufferM", "Buffer (m)")}>
            <input
              type="number"
              className="w-full rounded border px-2 py-1 text-sm"
              value={bufferM}
              onChange={(e) => setBufferM(Number(e.target.value))}
            />
          </FieldRow>
        ) : null}

        <div className="mt-2 flex gap-2">
          <Button size="sm" disabled={running || !layerId} onClick={() => void run()}>
            {running ? t("topology.running", "Running…") : t("topology.run", "Run")}
          </Button>
          {!isValidate && result?.features.length ? (
            <Button size="sm" variant="secondary" onClick={() => void applyToMap()}>
              {t("topology.applyToMap", "Apply to map")}
            </Button>
          ) : null}
        </div>

        {error ? <p className="mt-2 text-xs text-red-600">{error}</p> : null}

        {result?.validation ? (
          <div className="mt-2 text-xs" data-testid="topology-validation">
            <p className={result.validation.valid ? "text-green-700" : "text-amber-700"}>
              {result.validation.valid
                ? t("topology.valid", "All features valid")
                : t("topology.issueCount", "{{count}} issue(s)", {
                    count: result.validation.issues.length,
                  })}
            </p>
            <ul className="mt-1 max-h-24 overflow-auto">
              {result.validation.issues.map((issue, i) => (
                <li key={i} className="font-mono">
                  {issue.featureId}: {issue.code} — {issue.message}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {result && !isValidate ? (
          <p className="mt-2 text-xs text-[var(--survey-muted)]">
            {t("topology.outputCount", "{{count}} feature(s)", {
              count: result.featureCount,
            })}
          </p>
        ) : null}
      </InspectorSection>
    </Inspector>
  );
}
