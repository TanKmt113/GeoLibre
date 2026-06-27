import {
  DEFAULT_DOCK_LAYOUT,
  DEFAULT_MAP_VIEW,
  DEFAULT_PROJECT_SETTINGS,
  type ProjectTemplate,
} from "@survey/core";
import { ProjectRepository, serializeProject } from "@survey/core";
import {
  layersFromTemplate,
  TemplatePicker,
} from "@/modules/templates/template-picker";
import { Button, Dialog } from "@survey/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

const repo = new ProjectRepository();

export function ProjectGallery() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [template, setTemplate] = useState<ProjectTemplate | null>(null);
  const [projects, setProjects] = useState(repo.list());

  const refresh = () => setProjects(repo.list());

  const createProject = () => {
    const id = crypto.randomUUID();
    const record = serializeProject({
      id,
      name: name || `Project ${projects.length + 1}`,
      description: "",
      layers: template ? layersFromTemplate(template) : [],
      mapView: DEFAULT_MAP_VIEW,
      settings: template
        ? { ...DEFAULT_PROJECT_SETTINGS, coordinateSystemId: template.crs }
        : DEFAULT_PROJECT_SETTINGS,
      dockLayout: DEFAULT_DOCK_LAYOUT,
    });
    repo.save(record);
    refresh();
    setOpen(false);
    navigate(`/workspace/${id}`);
  };

  return (
    <div className="mx-auto flex min-h-full max-w-2xl flex-col justify-center p-8" data-testid="project-gallery">
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight">{t("app.title")}</h1>
        <p className="mt-1 text-sm text-[var(--survey-text-muted)]">
          Web GIS workspace for survey data
        </p>
      </div>
      <Button variant="primary" onClick={() => setOpen(true)} data-testid="project-new-btn">
        {t("project.new")}
      </Button>
      <ul className="mt-6 space-y-2">
        {projects.map((p) => (
          <li
            key={p.id}
            className="flex items-center justify-between rounded-lg border border-[var(--survey-border)] bg-[var(--survey-surface)] px-4 py-3 shadow-sm transition-shadow hover:shadow-md"
          >
            <div>
              <div className="font-medium">{p.name}</div>
              <div className="text-xs text-[var(--survey-text-muted)]">
                {p.updatedAt}
              </div>
            </div>
            <Button onClick={() => navigate(`/workspace/${p.id}`)}>
              {t("project.open")}
            </Button>
          </li>
        ))}
      </ul>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={t("project.new")}
        footer={
          <>
            <Button onClick={() => setOpen(false)}>{t("common.cancel")}</Button>
            <Button variant="primary" onClick={createProject} data-testid="project-create-submit">
              {t("common.create")}
            </Button>
          </>
        }
      >
        <label className="block text-sm">
          {t("project.name")}
          <input
            className="mt-1 w-full rounded-md border border-[var(--survey-border)] bg-[var(--survey-surface)] px-3 py-2 text-sm shadow-sm focus:outline focus:outline-2 focus:outline-offset-1 focus:outline-[var(--survey-primary)]"
            value={name}
            onChange={(e) => setName(e.target.value)}
            data-testid="project-name-input"
          />
        </label>
        <div className="mt-4">
          <TemplatePicker
            selectedId={template?.id}
            onSelect={setTemplate}
          />
        </div>
      </Dialog>
    </div>
  );
}
