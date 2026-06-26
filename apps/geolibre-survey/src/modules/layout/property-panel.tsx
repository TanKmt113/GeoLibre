import { useAppStore, useProjectStore } from "@survey/core";
import { Inspector } from "@survey/ui";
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
      <dl className="space-y-2 text-sm">
        <div>
          <dt className="text-[var(--survey-text-muted)]">ID</dt>
          <dd className="font-mono text-xs">{layer.id}</dd>
        </div>
        <div>
          <dt className="text-[var(--survey-text-muted)]">Name</dt>
          <dd>{layer.name}</dd>
        </div>
        <div>
          <dt className="text-[var(--survey-text-muted)]">Type</dt>
          <dd>{layer.type}</dd>
        </div>
        <div>
          <dt className="text-[var(--survey-text-muted)]">Visible</dt>
          <dd>{layer.visible ? "Yes" : "No"}</dd>
        </div>
        <div>
          <dt className="text-[var(--survey-text-muted)]">Opacity</dt>
          <dd>{Math.round(layer.opacity * 100)}%</dd>
        </div>
      </dl>
    </Inspector>
  );
}
