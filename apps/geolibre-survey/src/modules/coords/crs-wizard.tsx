import { useSurveyServices } from "@/core/providers";
import { useProjectStore, type CrsAssignment } from "@survey/core";
import { Button, Dialog } from "@survey/ui";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

export interface CrsWizardProps {
  layerId: string;
  candidates: Array<{
    projectionId: string;
    label?: string;
    confidence: number;
  }>;
  onConfirm: (assignment: CrsAssignment) => void;
  onCancel: () => void;
}

export function CrsWizard({
  layerId,
  candidates,
  onConfirm,
  onCancel,
}: CrsWizardProps) {
  const { t } = useTranslation();
  const { coords } = useSurveyServices();
  const layer = useProjectStore((s) => s.layers.find((l) => l.id === layerId));
  const [projectionId, setProjectionId] = useState(
    candidates[0]?.projectionId ?? "wgs84",
  );

  const options = useMemo(() => {
    const fromCandidates = candidates.map((c) => ({
      id: c.projectionId,
      label:
        c.label ??
        coords.registry.get(c.projectionId)?.label ??
        c.projectionId,
      confidence: c.confidence,
    }));
    if (!fromCandidates.length) {
      return coords.registry.list().slice(0, 12).map((p) => ({
        id: p.id,
        label: p.label,
        confidence: 0,
      }));
    }
    return fromCandidates;
  }, [candidates, coords.registry]);

  return (
    <Dialog
      open
      onClose={onCancel}
      title={t("crs.wizardTitle", "Assign coordinate system")}
      testId="crs-wizard-dialog"
    >
      <div className="flex flex-col gap-3 p-4">
        <p className="text-sm text-[var(--survey-muted)]">
          {t(
            "crs.wizardHint",
            "Map display for “{{name}}” is paused until you confirm the coordinate reference system.",
            { name: layer?.name ?? layerId },
          )}
        </p>
        <label className="flex flex-col gap-1 text-sm">
          {t("crs.projection", "Projection")}
          <select
            className="rounded border px-2 py-1"
            value={projectionId}
            onChange={(e) => setProjectionId(e.target.value)}
            data-testid="crs-wizard-projection"
          >
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
                {o.confidence > 0
                  ? ` (${Math.round(o.confidence * 100)}%)`
                  : ""}
              </option>
            ))}
          </select>
        </label>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onCancel}>
            {t("common.cancel")}
          </Button>
          <Button
            data-testid="crs-wizard-confirm"
            onClick={() =>
              onConfirm({
                projectionId,
                source: "user",
                assignedAt: Date.now(),
              })
            }
          >
            {t("crs.confirm", "Confirm CRS")}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

/** Listens for crs.wizardOpened and shows the CRS assignment dialog. */
export function CrsWizardHost() {
  const { bus, coords } = useSurveyServices();
  const [layerId, setLayerId] = useState<string | null>(null);

  useEffect(() => {
    return bus.subscribe("crs.wizardOpened", (e) => {
      setLayerId(e.layerId);
    });
  }, [bus]);

  if (!layerId) return null;

  const layer = useProjectStore.getState().layers.find((l) => l.id === layerId);
  const meta = layer?.metadata as Record<string, unknown> | undefined;
  const detection = meta?.crsDetection as
    | {
        candidates?: CrsWizardProps["candidates"];
      }
    | undefined;
  const candidates = detection?.candidates ?? [];

  const confirm = (assignment: CrsAssignment) => {
    if (!layer) return;
    useProjectStore.getState().updateLayer(layerId, {
      metadata: {
        ...layer.metadata,
        crsPendingWizard: false,
        crsAssignment: assignment,
      },
    });
    coords.detector.publishAssigned(layerId, assignment);
    setLayerId(null);
  };

  const cancel = () => {
    setLayerId(null);
  };

  return (
    <CrsWizard
      layerId={layerId}
      candidates={candidates}
      onConfirm={confirm}
      onCancel={cancel}
    />
  );
}
