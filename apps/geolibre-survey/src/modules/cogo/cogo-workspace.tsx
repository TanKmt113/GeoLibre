import { useSurveyServices } from "@/core/providers";
import {
  createAddLayerCommand,
  useFeatureStore,
  useNotificationStore,
  useProjectStore,
} from "@survey/core";
import type { CogoOp, CogoResult } from "@survey/cogo";
import { buildCadStyle } from "@survey/cad";
import { Button, Dialog } from "@survey/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  CogoOperationForms,
  DEFAULT_FORM,
  buildCogoInput,
  type CogoFormState,
} from "./cogo-operation-forms";

const OPS: CogoOp[] = [
  "forward",
  "inverse",
  "traverse",
  "resection",
  "bearing",
  "deflection",
];

interface CogoWorkspaceProps {
  open: boolean;
  onClose: () => void;
}

export function CogoWorkspace({ open, onClose }: CogoWorkspaceProps) {
  const { t } = useTranslation();
  const { cogo, coords, commands } = useSurveyServices();
  const addToast = useNotificationStore((s) => s.addToast);
  const [op, setOp] = useState<CogoOp>("traverse");
  const [form, setForm] = useState<CogoFormState>(DEFAULT_FORM);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<CogoResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    setRunning(true);
    setError(null);
    setResult(null);
    try {
      const input = buildCogoInput(op, form);
      const out = await cogo.run(op, input);
      setResult(out);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setRunning(false);
    }
  };

  const applyToMap = async () => {
    if (!result?.points?.length) return;
    const crs = "vn2000-ha-noi-3";
    const layerId = crypto.randomUUID();
    const features = result.points.map((p, i) => {
      const [lon, lat] = coords.transformer.transform(
        [p.easting, p.northing],
        crs,
        "wgs84",
      );
      return {
        id: crypto.randomUUID(),
        type: "Feature" as const,
        layerId,
        geometry: { type: "Point" as const, coordinates: [lon, lat] },
        properties: {
          id: p.id ?? `PT-${i + 1}`,
          easting: p.easting,
          northing: p.northing,
          cogoOp: op,
        },
      };
    });

    useFeatureStore.getState().setLayerData(layerId, features);
    await commands.execute(
      createAddLayerCommand({
        id: layerId,
        type: "vector",
        name: t("cogo.resultLayer", "COGO {{op}}", { op }),
        visible: true,
        opacity: 1,
        parentId: null,
        order: useProjectStore.getState().layers.length,
        metadata: {
          geometryType: "Point",
          style: buildCadStyle("Point", 3),
          nativeCrs: crs,
          displayCrs: "wgs84",
          stats: {
            featureCount: features.length,
            bounds: boundsFromFeatures(features),
            attributeFields: [
              { name: "easting", type: "number" },
              { name: "northing", type: "number" },
            ],
          },
        },
      }),
    );
    addToast(t("cogo.applied", "COGO points added to map"), "success");
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t("cogo.title", "COGO workspace")}
      testId="cogo-workspace-dialog"
    >
      <div className="flex max-h-[70vh] flex-col gap-3 overflow-y-auto text-sm">
        <label className="flex flex-col gap-1">
          <span>{t("cogo.operation", "Operation")}</span>
          <select
            className="rounded border px-2 py-1"
            value={op}
            onChange={(e) => setOp(e.target.value as CogoOp)}
            data-testid="cogo-op"
          >
            {OPS.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </label>

        <CogoOperationForms
          op={op}
          form={form}
          onChange={(patch) => setForm((f) => ({ ...f, ...patch }))}
        />

        {error ? <p className="text-xs text-red-600">{error}</p> : null}

        {result ? (
          <pre className="max-h-32 overflow-auto rounded bg-[var(--survey-panel)] p-2 text-xs">
            {JSON.stringify(result.metrics ?? result.points, null, 2)}
          </pre>
        ) : null}

        <div className="flex justify-end gap-2 pt-2">
          <Button size="sm" variant="secondary" onClick={onClose}>
            {t("common.cancel", "Cancel")}
          </Button>
          {result?.points?.length ? (
            <Button size="sm" variant="secondary" onClick={() => void applyToMap()}>
              {t("cogo.applyToMap", "Apply to map")}
            </Button>
          ) : null}
          <Button
            size="sm"
            disabled={running}
            onClick={() => void run()}
            data-testid="cogo-run"
          >
            {running ? t("cogo.running", "Running…") : t("cogo.run", "Run")}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

function boundsFromFeatures(
  features: Array<{ geometry: GeoJSON.Geometry | null }>,
): [number, number, number, number] {
  let w = Infinity;
  let s = Infinity;
  let e = -Infinity;
  let n = -Infinity;
  for (const f of features) {
    if (f.geometry?.type !== "Point") continue;
    const [x, y] = f.geometry.coordinates;
    w = Math.min(w, x);
    s = Math.min(s, y);
    e = Math.max(e, x);
    n = Math.max(n, y);
  }
  return Number.isFinite(w) ? [w, s, e, n] : [0, 0, 0, 0];
}
