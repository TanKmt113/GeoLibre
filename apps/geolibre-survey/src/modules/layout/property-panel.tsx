import { LayerMetadataPanel } from "@/modules/layer/layer-metadata-panel";
import { LayerStylePanel } from "@/modules/layer/layer-style-panel";
import { useAppStore, useProjectStore } from "@survey/core";
import { FieldRow, Inspector, InspectorSection } from "@survey/ui";
import { useTranslation } from "react-i18next";

export function PropertyPanel() {
  const { t } = useTranslation();
  const selectedLayerId = useAppStore((s) => s.selectedLayerId);
  const layer = useProjectStore((s) =>
    s.layers.find((l) => l.id === selectedLayerId),
  );

  if (!layer) {
    return (
      <Inspector
        title={t("property.title")}
        emptyMessage={t("property.noSelection")}
      />
    );
  }

  return (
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
          <LayerMetadataPanel layer={layer} />
          <LayerStylePanel layer={layer} />
        </>
      )}
    </Inspector>
  );
}
