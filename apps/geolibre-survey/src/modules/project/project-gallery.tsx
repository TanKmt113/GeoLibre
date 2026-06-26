import { DEFAULT_MAP_VIEW } from "@survey/core";
import { ProjectRepository, serializeProject } from "@survey/core";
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
  const [projects, setProjects] = useState(repo.list());

  const refresh = () => setProjects(repo.list());

  const createProject = () => {
    const id = crypto.randomUUID();
    const record = serializeProject({
      id,
      name: name || `Project ${projects.length + 1}`,
      description: "",
      layers: [],
      mapView: DEFAULT_MAP_VIEW,
    });
    repo.save(record);
    refresh();
    setOpen(false);
    navigate(`/workspace/${id}`);
  };

  return (
    <div className="mx-auto max-w-2xl p-8" data-testid="project-gallery">
      <h1 className="mb-6 text-2xl font-semibold">{t("app.title")}</h1>
      <Button variant="primary" onClick={() => setOpen(true)} data-testid="project-new-btn">
        {t("project.new")}
      </Button>
      <ul className="mt-6 space-y-2">
        {projects.map((p) => (
          <li
            key={p.id}
            className="flex items-center justify-between rounded border border-[var(--survey-border)] bg-[var(--survey-surface)] px-4 py-3"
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
            className="mt-1 w-full rounded border border-[var(--survey-border)] px-2 py-1"
            value={name}
            onChange={(e) => setName(e.target.value)}
            data-testid="project-name-input"
          />
        </label>
      </Dialog>
    </div>
  );
}
