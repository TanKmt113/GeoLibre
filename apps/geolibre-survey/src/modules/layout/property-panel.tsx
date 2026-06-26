import { useSurveyServices } from "@/core/providers";
import { LayerMetadataPanel } from "@/modules/layer/layer-metadata-panel";
import { LayerStylePanel } from "@/modules/layer/layer-style-panel";
import { CrsWizard } from "@/modules/coords/crs-wizard";
import {
  useAppStore,
  useProjectStore,
  type CrsAssignment,
} from "@survey/core";
import { Button, FieldRow, Inspector, InspectorSection } from "@survey/ui";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

function readCrsAssignment(
  metadata: Record<string, unknown>,
): CrsAssignment | undefined {
  const raw = metadata.crsAssignment;
  if (!raw || typeof raw !== "object") return undefined;
  const a = raw as CrsAssignment;
  return a.projectionId ? a : undefined;
}

export function PropertyPanel() {
  const { t } = useTranslation();
  const { coords } = useSurveyServices();
  const selectedLayerId = useAppStore((s) => s.selectedLayerId);
  const layer = useProjectStore((s) =>
    s.layers.find((l) => l.id === selectedLayerId),
  );
  const [wizardOpen, setWizardOpen] = useState(false);

  const wizardCandidates = useMemo(() => {
    if (!layer) return [];
    const meta = layer.metadata as Record<string, unknown>;
    const detection = meta.crsDetection as
      | {
          candidates?: Array<{
            projectionId: string;
            label?: string;
            confidence: number;
          }>;
        }
      | undefined;
    if (detection?.candidates?.length) return detection.candidates;
    return coords.registry.list().slice(0, 12).map((p) => ({
      projectionId: p.id,
      label: p.label,
      confidence: 0.5,
    }));
  }, [layer, coords.registry]);

  if (!layer) {
    return (
      <Inspector
        title={t("property.title")}
        emptyMessage={t("property.noSelection")}
      />
    );
  }

  const meta = layer.metadata as Record<string, unknown>;
  const assignment = readCrsAssignment(meta);
  const projectionLabel = assignment
    ? (coords.registry.get(assignment.projectionId)?.label ??
      assignment.projectionId)
    : t("crs.unassigned", "Not assigned");

  const confirmCrs = (next: CrsAssignment) => {
    useProjectStore.getState().updateLayer(layer.id, {
      metadata: {
        ...layer.metadata,
        crsPendingWizard: false,
        crsAssignment: next,
      },
    });
    coords.detector.publishAssigned(layer.id, next);
    setWizardOpen(false);
  };

  return (
    <>
      <Inspector title={t("property.title")}>
        <InspectorSection title={t("property.general", "General")}>
          <FieldRow label={t("property.name", "Name")}>{layer.name}</FieldRow>
          <FieldRow label={t("property.type", "Type")}>
            <span className="capitalize">{layer.type}</span>
          </FieldRow>
          <FieldRow label={t("property.visible", "Visible")}>
            {layer.visible ? t("common.yes", "Yes") : t("common.no", "No")}
          </FieldRow>
          <FieldRow label={t("property.opacity", "Opacity")}>
            {Math.round(layer.opacity * 100)}%
          </FieldRow>
        </InspectorSection>
        {layer.type === "vector" && (
          <>
            <InspectorSection title={t("crs.section", "Coordinate system")}>
              <FieldRow label={t("crs.current", "CRS")}>
                {projectionLabel}
              </FieldRow>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setWizardOpen(true)}
                data-testid="property-crs-override"
              >
                {t("crs.change", "Change CRS…")}
              </Button>
            </InspectorSection>
            <LayerMetadataPanel layer={layer} />
            <LayerStylePanel layer={layer} />
          </>
        )}
      </Inspector>
      {wizardOpen ? (
        <CrsWizard
          layerId={layer.id}
          candidates={wizardCandidates}
          onConfirm={confirmCrs}
          onCancel={() => setWizardOpen(false)}
        />
      ) : null}
    </>
  );
}
