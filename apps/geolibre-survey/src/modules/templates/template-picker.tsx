import {
  layersFromTemplate,
  listAllTemplates,
  saveCustomTemplate,
  snapshotTemplateFromProject,
  type ProjectTemplate,
} from "@survey/core";
import { Button, FieldRow } from "@survey/ui";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

interface TemplatePickerProps {
  onSelect: (template: ProjectTemplate | null) => void;
  selectedId?: string;
}

export function TemplatePicker({ onSelect, selectedId }: TemplatePickerProps) {
  const { t } = useTranslation();
  const templates = useMemo(() => listAllTemplates(), []);

  return (
    <div className="space-y-3" data-testid="template-picker">
      <FieldRow label={t("templates.pick", "Start from template")}>
        <select
          className="survey-input w-full"
          value={selectedId ?? ""}
          onChange={(e) => {
            const tpl = templates.find((t) => t.id === e.target.value) ?? null;
            onSelect(tpl);
          }}
        >
          <option value="">{t("templates.blank", "Blank project")}</option>
          {templates.map((tpl) => (
            <option key={tpl.id} value={tpl.id}>
              {tpl.name} ({tpl.category})
            </option>
          ))}
        </select>
      </FieldRow>
      <p className="text-xs text-[var(--survey-text-muted)]">
        {t("templates.hint", "Templates seed layers and CRS — import data after opening.")}
      </p>
    </div>
  );
}

export function SaveProjectTemplateButton({
  projectName,
  crs,
  layers,
}: {
  projectName: string;
  crs: string;
  layers: Array<{ type: string; name: string; metadata?: Record<string, unknown> }>;
}) {
  const { t } = useTranslation();
  const [name, setName] = useState(`${projectName} template`);

  return (
    <div className="flex gap-2">
      <input
        className="survey-input flex-1"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder={t("templates.saveName", "Template name")}
      />
      <Button
        size="sm"
        onClick={() => {
          const tpl = snapshotTemplateFromProject({ name, crs, layers });
          saveCustomTemplate(tpl);
        }}
      >
        {t("templates.save", "Save template")}
      </Button>
    </div>
  );
}

export { layersFromTemplate };
