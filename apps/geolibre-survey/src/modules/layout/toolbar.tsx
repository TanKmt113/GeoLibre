import { ExportToolbarButton } from "@/modules/export/export-toolbar-button";
import { BatchTransformToolbarButton } from "@/modules/coords/batch-transform-toolbar-button";
import { GeometryToolbarButton } from "@/modules/processing/geometry-toolbar-button";
import { ValidationToolbarButton } from "@/modules/processing/validation-toolbar-button";
import { ImportToolbarButton } from "@/modules/import/import-toolbar-button";
import { AddDataMenu } from "@/modules/import/add-data-menu";
import { SelectionToolbar } from "@/modules/selection/selection-toolbar";
import { useSurveyServices } from "@/core/providers";
import { SettingsDialog } from "@/modules/settings/settings-dialog";
import { useNotificationStore } from "@survey/core";
import { Button, Toolbar, ToolbarDivider } from "@survey/ui";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";
import { useProjectActions } from "@/modules/project/use-project-actions";

function shortId(id: string | undefined): string {
  if (!id) return "—";
  return id.length > 12 ? `${id.slice(0, 8)}…` : id;
}

export function SurveyToolbar() {
  const { t } = useTranslation();
  const { commands, workers, plugins } = useSurveyServices();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const navigate = useNavigate();
  const { projectId } = useParams();
  const { saveProject, closeProject } = useProjectActions();
  const addToast = useNotificationStore((s) => s.addToast);
  const pluginButtons = plugins.getContributions().toolbarButtons;

  const refreshStacks = () => {
    setCanUndo(commands.canUndo());
    setCanRedo(commands.canRedo());
  };

  useEffect(() => {
    const syncStacks = () => {
      setCanUndo(commands.canUndo());
      setCanRedo(commands.canRedo());
    };
    syncStacks();
    const id = window.setInterval(syncStacks, 500);
    return () => clearInterval(id);
  }, [commands]);

  return (
    <>
      <Toolbar
        left={
          <>
            <Button size="sm" variant="ghost" onClick={() => navigate("/")}>
              {t("project.gallery")}
            </Button>
            <ToolbarDivider />
            <Button size="sm" onClick={() => void saveProject()}>
              {t("project.save")}
            </Button>
            <Button
              size="sm"
              onClick={() => {
                closeProject();
                navigate("/");
              }}
            >
              {t("project.close")}
            </Button>
            <ToolbarDivider />
            <ImportToolbarButton />
            <AddDataMenu />
            <BatchTransformToolbarButton />
            <GeometryToolbarButton />
            <ValidationToolbarButton />
            <ExportToolbarButton />
          </>
        }
        center={
          <div className="flex items-center gap-3">
            <span className="survey-badge" title={projectId}>
              {shortId(projectId)}
            </span>
            <SelectionToolbar />
          </div>
        }
        right={
          <>
            <Button
              size="sm"
              variant="ghost"
              disabled={!canUndo}
              onClick={() => void commands.undo().then(refreshStacks)}
            >
              {t("toolbar.undo")}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={!canRedo}
              onClick={() => void commands.redo().then(refreshStacks)}
            >
              {t("toolbar.redo")}
            </Button>
            <ToolbarDivider />
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                void workers.run("raster", { demo: true }).then(() => {
                  addToast("Worker completed", "success");
                });
              }}
            >
              {t("toolbar.stubWorker")}
            </Button>
            {pluginButtons.map((btn) => (
              <Button
                key={btn.id}
                size="sm"
                variant="ghost"
                onClick={btn.onClick}
                data-testid={`plugin-toolbar-${btn.id}`}
              >
                {btn.label}
              </Button>
            ))}
            <Button size="sm" onClick={() => setSettingsOpen(true)}>
              {t("toolbar.settings")}
            </Button>
          </>
        }
      />
      <SettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </>
  );
}
