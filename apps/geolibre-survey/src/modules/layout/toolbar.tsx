import { IconUpload } from "@/components/icons";
import { openImportFilePicker } from "@/modules/import/import-file-picker";
import { useCadImportActions } from "@/modules/import/cad-import-host";
import { useSurveyServices } from "@/core/providers";
import {
  ToolbarDropdown,
  ToolbarMenuDivider,
  ToolbarMenuItem,
} from "@/modules/layout/toolbar-dropdown";
import {
  SurveyWorkspaceHost,
  type SurveyWorkspaceTool,
} from "@/modules/layout/survey-workspace-host";
import { SettingsDialog } from "@/modules/settings/settings-dialog";
import { SelectionToolbar } from "@/modules/selection/selection-toolbar";
import { SceneToolbar } from "@/modules/scene/scene-toolbar";
import { CogImportDialog } from "@/modules/raster/cog-import-dialog";
import { LidarImportDialog } from "@/modules/lidar/lidar-import-dialog";
import { PhotogrammetryImportDialog } from "@/modules/photogrammetry/photogrammetry-import-dialog";
import { TerrainImportDialog } from "@/modules/terrain/terrain-import-dialog";
import { useProjectActions } from "@/modules/project/use-project-actions";
import { useNotificationStore, useProjectStore } from "@survey/core";
import { Button, Toolbar, ToolbarDivider } from "@survey/ui";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";

function shortId(id: string | undefined): string {
  if (!id) return "—";
  return id.length > 12 ? `${id.slice(0, 8)}…` : id;
}

export function SurveyToolbar() {
  const { t } = useTranslation();
  const { commands, workers, plugins, stubs } = useSurveyServices();
  const { pickDxf, pickDwg } = useCadImportActions();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [cogImportOpen, setCogImportOpen] = useState(false);
  const [terrainImportOpen, setTerrainImportOpen] = useState(false);
  const [lidarImportOpen, setLidarImportOpen] = useState(false);
  const [photoImportOpen, setPhotoImportOpen] = useState(false);
  const [workspaceTool, setWorkspaceTool] = useState<SurveyWorkspaceTool | null>(
    null,
  );
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const navigate = useNavigate();
  const { projectId } = useParams();
  const { saveProject, closeProject } = useProjectActions();
  const addToast = useNotificationStore((s) => s.addToast);
  const developerMode = useProjectStore((s) => s.settings.developerMode);
  const pluginButtons = plugins.getContributions().toolbarButtons;

  const openTool = (tool: SurveyWorkspaceTool) => setWorkspaceTool(tool);
  const closeTool = () => setWorkspaceTool(null);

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

  const onGisImport = () => {
    const opened = openImportFilePicker();
    if (!opened) {
      addToast(t("import.pickerUnavailable"), "warning");
    }
  };

  const onPhase5Stub = async (kind: "lidar" | "cog") => {
    const ping =
      kind === "lidar"
        ? await stubs.pointCloud.ping()
        : await stubs.raster.ping();
    addToast(t("import.phase5Stub", { message: ping.message }), "info");
  };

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

            <ToolbarDropdown
              label={t("toolbar.menu.data")}
              testId="toolbar-menu-data"
              variant="primary"
            >
              <ToolbarMenuItem
                testId="import-file-btn"
                onClick={onGisImport}
              >
                <span className="inline-flex items-center gap-1.5">
                  <IconUpload />
                  {t("import.open")}
                </span>
              </ToolbarMenuItem>
              <ToolbarMenuDivider />
              <ToolbarMenuItem testId="add-data-dxf" onClick={pickDxf}>
                {t("cad.import.menu")}
              </ToolbarMenuItem>
              <ToolbarMenuItem testId="add-data-dwg" onClick={pickDwg}>
                {t("cad.dwg.menu")}
              </ToolbarMenuItem>
              <ToolbarMenuDivider />
              <ToolbarMenuItem
                testId="add-data-lidar"
                onClick={() => setLidarImportOpen(true)}
              >
                {t("import.lidar.menu")}
              </ToolbarMenuItem>
              <ToolbarMenuItem
                testId="add-data-cog"
                onClick={() => setCogImportOpen(true)}
              >
                {t("import.raster.menu")}
              </ToolbarMenuItem>
              <ToolbarMenuItem
                testId="add-data-terrain"
                onClick={() => setTerrainImportOpen(true)}
              >
                {t("import.terrain.menu")}
              </ToolbarMenuItem>
              <ToolbarMenuItem
                testId="add-data-photogrammetry"
                onClick={() => setPhotoImportOpen(true)}
              >
                {t("import.photogrammetry.menu")}
              </ToolbarMenuItem>
            </ToolbarDropdown>

            <ToolbarDropdown label={t("toolbar.menu.scene")} testId="toolbar-menu-scene">
              <ToolbarMenuItem
                testId="toolbar-scene-bookmarks"
                onClick={() => openTool("sceneBookmarks")}
              >
                {t("scene.bookmarks.title")}
              </ToolbarMenuItem>
              <ToolbarMenuItem
                testId="toolbar-layer3d-manager"
                onClick={() => openTool("layer3d")}
              >
                {t("layer3d.manager.menu")}
              </ToolbarMenuItem>
            </ToolbarDropdown>

            <ToolbarDropdown label={t("toolbar.menu.survey")} testId="toolbar-menu-survey">
              <ToolbarMenuItem
                testId="toolbar-cogo"
                onClick={() => openTool("cogo")}
              >
                {t("cogo.toolbar")}
              </ToolbarMenuItem>
              <ToolbarMenuItem
                testId="toolbar-measure"
                onClick={() => openTool("measure")}
              >
                {t("measure.toolbar")}
              </ToolbarMenuItem>
              <ToolbarMenuItem
                testId="toolbar-parcel"
                onClick={() => openTool("parcel")}
              >
                {t("parcel.toolbar")}
              </ToolbarMenuItem>
            </ToolbarDropdown>

            <ToolbarDropdown label={t("toolbar.menu.cad")} testId="toolbar-menu-cad">
              <ToolbarMenuItem
                testId="toolbar-cad-layers"
                onClick={() => openTool("cadLayers")}
              >
                {t("cadLayer.toolbar")}
              </ToolbarMenuItem>
              <ToolbarMenuItem
                testId="toolbar-labels"
                onClick={() => openTool("labels")}
              >
                {t("labels.toolbar")}
              </ToolbarMenuItem>
              <ToolbarMenuItem
                testId="toolbar-symbols"
                onClick={() => openTool("symbols")}
              >
                {t("symbols.toolbar")}
              </ToolbarMenuItem>
            </ToolbarDropdown>

            <ToolbarDropdown
              label={t("toolbar.menu.analysis")}
              testId="toolbar-menu-analysis"
            >
              <ToolbarMenuItem
                testId="toolbar-batch-transform"
                onClick={() => openTool("batchTransform")}
              >
                {t("coords.batchShort")}
              </ToolbarMenuItem>
              <ToolbarMenuItem
                testId="toolbar-edit"
                onClick={() => openTool("edit")}
              >
                {t("edit.toolbar")}
              </ToolbarMenuItem>
              <ToolbarMenuItem
                testId="toolbar-geometry-tools"
                onClick={() => openTool("geometry")}
              >
                {t("geometry.toolbar")}
              </ToolbarMenuItem>
              <ToolbarMenuItem
                testId="toolbar-topology"
                onClick={() => openTool("topology")}
              >
                {t("topology.toolbar")}
              </ToolbarMenuItem>
              <ToolbarMenuItem
                testId="toolbar-validation"
                onClick={() => openTool("validation")}
              >
                {t("validation.toolbar")}
              </ToolbarMenuItem>
              <ToolbarMenuItem
                testId="toolbar-measure3d"
                onClick={() => openTool("measure3d")}
              >
                {t("measure3d.toolbar")}
              </ToolbarMenuItem>
              <ToolbarMenuItem
                testId="toolbar-analysis-workspace"
                onClick={() => openTool("analysis")}
              >
                {t("analysis.toolbar", "Analysis workspace")}
              </ToolbarMenuItem>
              <ToolbarMenuItem
                testId="toolbar-raster-analysis"
                onClick={() => openTool("rasterAnalysis")}
              >
                {t("raster.analysis.toolbar")}
              </ToolbarMenuItem>
              <ToolbarMenuItem
                testId="toolbar-terrain-analysis"
                onClick={() => openTool("terrainAnalysis")}
              >
                {t("terrain.analysis.toolbar")}
              </ToolbarMenuItem>
            </ToolbarDropdown>

            <ToolbarDropdown label={t("toolbar.menu.output")} testId="toolbar-menu-output">
              <ToolbarMenuItem
                testId="toolbar-print"
                onClick={() => openTool("print")}
              >
                {t("print.toolbar")}
              </ToolbarMenuItem>
              <ToolbarMenuItem
                testId="toolbar-report"
                onClick={() => openTool("report")}
              >
                {t("report.toolbar")}
              </ToolbarMenuItem>
              <ToolbarMenuItem
                testId="toolbar-export"
                onClick={() => openTool("export")}
              >
                {t("export.toolbar")}
              </ToolbarMenuItem>
            </ToolbarDropdown>
          </>
        }
        center={
          <div className="flex items-center gap-3">
            <span className="survey-badge" title={projectId}>
              {shortId(projectId)}
            </span>
            <SelectionToolbar />
            <SceneToolbar />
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
            {pluginButtons.length > 0 ? (
              <ToolbarDropdown
                label={t("toolbar.menu.plugins")}
                testId="toolbar-menu-plugins"
                variant="ghost"
              >
                {pluginButtons.map((btn) => (
                  <ToolbarMenuItem
                    key={btn.id}
                    testId={`plugin-toolbar-${btn.id}`}
                    onClick={btn.onClick}
                  >
                    {btn.label}
                  </ToolbarMenuItem>
                ))}
              </ToolbarDropdown>
            ) : null}
            {developerMode ? (
              <>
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
              </>
            ) : null}
            <ToolbarDivider />
            <Button size="sm" onClick={() => setSettingsOpen(true)}>
              {t("toolbar.settings")}
            </Button>
          </>
        }
      />
      <SurveyWorkspaceHost tool={workspaceTool} onClose={closeTool} />
      <CogImportDialog open={cogImportOpen} onClose={() => setCogImportOpen(false)} />
      <TerrainImportDialog
        open={terrainImportOpen}
        onClose={() => setTerrainImportOpen(false)}
      />
      <LidarImportDialog
        open={lidarImportOpen}
        onClose={() => setLidarImportOpen(false)}
      />
      <PhotogrammetryImportDialog
        open={photoImportOpen}
        onClose={() => setPhotoImportOpen(false)}
      />
      <SettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </>
  );
}
