import type { COGSource } from "@survey/raster";
import { useTranslation } from "react-i18next";

export function CogMetadataPanel({ source }: { source: COGSource }) {
  const { t } = useTranslation();
  return (
    <div className="space-y-2 rounded-md border border-[var(--survey-border)] p-3 text-sm">
      <div>
        <span className="text-[var(--survey-text-muted)]">{t("import.cog.uri")}: </span>
        {source.uri}
      </div>
      <div>
        <span className="text-[var(--survey-text-muted)]">{t("import.cog.size")}: </span>
        {source.width} × {source.height}
      </div>
      <div>
        <span className="text-[var(--survey-text-muted)]">{t("import.cog.bands")}: </span>
        {source.bands.length}
      </div>
      <ul className="list-inside list-disc text-xs text-[var(--survey-text-muted)]">
        {source.bands.map((b) => (
          <li key={b.index}>
            #{b.index + 1} nodata={b.nodata ?? "—"} {b.colorInterp ?? "gray"}
          </li>
        ))}
      </ul>
      <div>
        <span className="text-[var(--survey-text-muted)]">{t("import.cog.overviews")}: </span>
        {source.overviews.join(", ")}
      </div>
      <div>
        <span className="text-[var(--survey-text-muted)]">{t("import.cog.bounds")}: </span>
        {source.bounds.map((n) => n.toFixed(4)).join(", ")}
      </div>
    </div>
  );
}
