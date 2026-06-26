import { useSurveyServices } from "@/core/providers";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

export function ProjectionViewer() {
  const { t } = useTranslation();
  const { coords } = useSurveyServices();
  const [filter, setFilter] = useState("");
  const projections = useMemo(() => coords.registry.list(), [coords.registry]);

  const filtered = projections.filter((p) => {
    const q = filter.toLowerCase();
    return (
      p.label.toLowerCase().includes(q) ||
      p.id.toLowerCase().includes(q) ||
      String(p.epsg ?? "").includes(q)
    );
  });

  return (
    <div className="space-y-2 text-xs" data-testid="projection-viewer">
      <input
        type="search"
        className="w-full rounded border px-2 py-1"
        placeholder={t("devtools.projectionSearch", "Search projections…")}
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        data-testid="projection-viewer-search"
      />
      <ul className="max-h-40 space-y-1 overflow-auto">
        {filtered.map((p) => (
          <li
            key={p.id}
            className="rounded border border-[var(--survey-border)] px-2 py-1"
            data-testid="projection-viewer-row"
          >
            <div className="font-medium">
              {p.label} {p.epsg ? `(EPSG:${p.epsg})` : ""}
            </div>
            <div className="truncate font-mono text-[var(--survey-muted)]">{p.id}</div>
            <div className="truncate font-mono text-[10px] text-[var(--survey-muted)]">
              {p.proj4}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
