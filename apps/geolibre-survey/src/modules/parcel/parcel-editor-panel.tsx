import { useSurveyServices } from "@/core/providers";
import {
  createMergeParcelCommand,
  createSplitParcelCommand,
  createVertexEditCommand,
  useAppStore,
  useCadStore,
  useFeatureStore,
  useNotificationStore,
  useProjectStore,
  useSelectionStore,
} from "@survey/core";
import {
  ParcelEditor,
  buildSplitFeatures,
  type ParcelEditResult,
} from "@survey/parcel";
import { runTopologyOp } from "@survey/topology";
import { Button, FieldRow, Inspector, InspectorSection } from "@survey/ui";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

function collectFeatures(layerId: string) {
  return useFeatureStore.getState().getFeaturePage(layerId, 0, 10_000);
}

function toGeoFeature(f: ReturnType<typeof collectFeatures>[number]): GeoJSON.Feature {
  return {
    type: "Feature",
    id: f.id,
    properties: f.properties,
    geometry: f.geometry ?? undefined,
  };
}

export function ParcelEditorPanel() {
  const { t } = useTranslation();
  const { commands } = useSurveyServices();
  const addToast = useNotificationStore((s) => s.addToast);
  const allLayers = useProjectStore((s) => s.layers);
  const layers = useMemo(
    () => allLayers.filter((l) => l.type === "vector"),
    [allLayers],
  );
  const selectedIds = useSelectionStore((s) => s.selectedFeatureIds);
  const pointer = useAppStore((s) => s.pointerCoords);

  const [layerId, setLayerId] = useState("");
  const [vertexIndex, setVertexIndex] = useState(0);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<ParcelEditResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const editor = useMemo(() => {
    if (!layerId) return null;
    return new ParcelEditor(layerId, {
      isLayerEditable: (id) => {
        const state = useCadStore.getState().layerStates.get(id);
        return !state?.locked && !state?.frozen;
      },
      splitPolygon: (polygon, cutter) => {
        const out = runTopologyOp("split", { polygon, cutter });
        return out.features;
      },
      mergePolygons: (features) => {
        const out = runTopologyOp("merge", { features });
        return out.features[0] ?? { type: "Feature", properties: {}, geometry: undefined };
      },
    });
  }, [layerId]);

  const features = useMemo(
    () => (layerId ? collectFeatures(layerId).map(toGeoFeature) : []),
    [layerId, result],
  );

  const selectedFeature = features.find((f) =>
    selectedIds.includes(String(f.id ?? "")),
  );

  const runSplit = async () => {
    if (!editor || !selectedFeature?.geometry || selectedFeature.geometry.type !== "Polygon") {
      setError(t("parcel.noSelection", "Select a parcel polygon"));
      return;
    }
    const ring = selectedFeature.geometry.coordinates[0];
    if (!ring || ring.length < 4) return;
    const midX = ((ring[0]![0] as number) + (ring[2]![0] as number)) / 2;
    const cutLine: GeoJSON.LineString = {
      type: "LineString",
      coordinates: [
        [midX, ring[0]![1] as number],
        [midX, ring[2]![1] as number],
      ],
    };

    setRunning(true);
    setError(null);
    const out = editor.split(selectedFeature, {
      featureId: String(selectedFeature.id),
      cutLine,
    });
    setResult(out);
    if (!out.success) {
      setError(out.error?.message ?? "Split failed");
      setRunning(false);
      return;
    }

    const prev = collectFeatures(layerId);
    const splitParts = runTopologyOp("split", {
      polygon: selectedFeature,
      cutter: cutLine,
    }).features;
    const newIds = out.newFeatureIds ?? [];
    const newFeatures = buildSplitFeatures(selectedFeature, splitParts, newIds).map(
      (f, i) => ({
        id: newIds[i]!,
        type: "Feature" as const,
        layerId,
        geometry: f.geometry ?? null,
        properties: f.properties ?? {},
      }),
    );
    const next = [
      ...prev.filter((f) => f.id !== String(selectedFeature.id)),
      ...newFeatures,
    ];
    await commands.execute(createSplitParcelCommand(layerId, prev, next));
    addToast(t("parcel.splitDone", "Parcel split"), "success");
    setRunning(false);
  };

  const runMerge = async () => {
    if (!editor) return;
    const ids = selectedIds.length >= 2 ? selectedIds : features.slice(0, 2).map((f) => String(f.id));
    setRunning(true);
    setError(null);
    const out = editor.merge(features, { featureIds: ids });
    setResult(out);
    if (!out.success) {
      setError(out.error?.message ?? "Merge failed");
      setRunning(false);
      return;
    }

    const prev = collectFeatures(layerId);
    const toMerge = features.filter((f) => ids.includes(String(f.id)));
    const merged = runTopologyOp("merge", { features: toMerge }).features[0];
    const mergedId = out.newFeatureIds?.[0] ?? crypto.randomUUID();
    const next = [
      ...prev.filter((f) => !ids.includes(f.id)),
      {
        id: mergedId,
        type: "Feature" as const,
        layerId,
        geometry: merged?.geometry ?? null,
        properties: {
          ...toMerge[0]?.properties,
          parcelId: `MERGED-${mergedId.slice(0, 6)}`,
        },
      },
    ];
    await commands.execute(createMergeParcelCommand(layerId, prev, next));
    addToast(t("parcel.mergeDone", "Parcels merged"), "success");
    setRunning(false);
  };

  const runVertexMove = async () => {
    if (!editor || !selectedFeature) {
      setError(t("parcel.noSelection", "Select a parcel polygon"));
      return;
    }
    const position = pointer ?? [0, 0];
    setRunning(true);
    setError(null);
    const out = editor.editVertex(selectedFeature, {
      featureId: String(selectedFeature.id),
      vertexIndex,
      position,
      operation: "vertex-move",
    });
    setResult(out);
    if (!out.success) {
      setError(out.error?.message ?? "Vertex edit failed");
      setRunning(false);
      return;
    }

    const prev = collectFeatures(layerId);
    const next = prev.map((f) => {
      if (f.id !== String(selectedFeature.id) || !f.geometry || f.geometry.type !== "Polygon") {
        return f;
      }
      const ring = [...f.geometry.coordinates[0]!];
      ring[vertexIndex] = position;
      if (vertexIndex === 0) ring[ring.length - 1] = position;
      return {
        ...f,
        geometry: { type: "Polygon" as const, coordinates: [ring] },
      };
    });
    await commands.execute(createVertexEditCommand(layerId, prev, next));
    addToast(t("parcel.vertexMoved", "Vertex updated (snapped cursor)"), "success");
    setRunning(false);
  };

  return (
    <Inspector>
      <InspectorSection title={t("parcel.title", "Parcel editor")}>
        <FieldRow label={t("parcel.layer", "Layer")}>
          <select
            className="w-full rounded border px-2 py-1 text-sm"
            value={layerId}
            onChange={(e) => setLayerId(e.target.value)}
            data-testid="parcel-layer"
          >
            <option value="">{t("parcel.pickLayer", "Select layer…")}</option>
            {layers.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </FieldRow>

        <div className="mt-2 flex flex-wrap gap-2">
          <Button size="sm" disabled={running || !layerId} onClick={() => void runSplit()}>
            {t("parcel.split", "Split")}
          </Button>
          <Button size="sm" disabled={running || !layerId} onClick={() => void runMerge()}>
            {t("parcel.merge", "Merge")}
          </Button>
        </div>

        <FieldRow label={t("parcel.vertexIndex", "Vertex #")}>
          <input
            type="number"
            min={0}
            className="w-full rounded border px-2 py-1 text-sm"
            value={vertexIndex}
            onChange={(e) => setVertexIndex(Number(e.target.value))}
          />
        </FieldRow>
        <Button
          size="sm"
          variant="secondary"
          disabled={running || !layerId || !pointer}
          onClick={() => void runVertexMove()}
          data-testid="parcel-vertex-move"
        >
          {t("parcel.moveVertex", "Move vertex to cursor")}
        </Button>
        <p className="text-xs text-[var(--survey-muted)]">
          {t("parcel.snapHint", "Enable snap in Edit toolbar — cursor uses snapped position")}
        </p>

        {error ? <p className="mt-2 text-xs text-red-600">{error}</p> : null}
        {result?.topologyReport && !result.topologyReport.valid ? (
          <ul className="mt-2 max-h-24 overflow-auto text-xs">
            {result.topologyReport.issues.map((issue, i) => (
              <li key={i}>
                {issue.featureId}: {issue.message}
              </li>
            ))}
          </ul>
        ) : null}
      </InspectorSection>
    </Inspector>
  );
}
