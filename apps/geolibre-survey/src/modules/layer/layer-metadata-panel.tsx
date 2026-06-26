import type { LayerNode, LayerSourceInfo, LayerStats } from "@survey/core";
import { FieldRow, InspectorSection } from "@survey/ui";
import { useTranslation } from "react-i18next";

interface LayerMetadataPanelProps {
  layer: LayerNode;
}

function readSource(metadata: Record<string, unknown>): LayerSourceInfo | null {
  const src = metadata.source;
  if (!src || typeof src !== "object") return null;
  return src as LayerSourceInfo;
}

function readStats(metadata: Record<string, unknown>): LayerStats | null {
  const stats = metadata.stats;
  if (!stats || typeof stats !== "object") return null;
  return stats as LayerStats;
}

export function LayerMetadataPanel({ layer }: LayerMetadataPanelProps) {
  const { t } = useTranslation();
  const source = readSource(layer.metadata);
  const stats = readStats(layer.metadata);
  const crs = layer.metadata.crs as { epsg?: number; assumed?: boolean } | undefined;

  if (!source && !stats && !crs) return null;

  return (
    <InspectorSection title={t("layer.metadata.title", "Source")}>
      {source && (
        <>
          <FieldRow label={t("layer.metadata.source", "File")}>{source.fileName}</FieldRow>
          <FieldRow label={t("layer.metadata.importedAt", "Imported")}>
            {new Date(source.importedAt).toLocaleString()}
          </FieldRow>
        </>
      )}
      {stats && (
        <>
          <FieldRow label={t("layer.metadata.features", "Features")}>
            {stats.featureCount}
          </FieldRow>
          <FieldRow label={t("layer.metadata.bounds", "Bounds")}>
            <span className="font-mono text-[11px]">
              {stats.bounds.map((n) => n.toFixed(4)).join(", ")}
            </span>
          </FieldRow>
        </>
      )}
      {crs && (
        <FieldRow label="CRS">
          EPSG:{crs.epsg ?? "?"}
          {crs.assumed ? ` (${t("layer.metadata.assumed", "assumed")})` : ""}
        </FieldRow>
      )}
    </InspectorSection>
  );
}
