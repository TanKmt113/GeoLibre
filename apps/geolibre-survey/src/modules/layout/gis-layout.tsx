import { CrsWizardHost } from "@/modules/coords/crs-wizard";
import { ImportFileHost } from "@/modules/import/import-file-host";
import { ImportPreviewDialog } from "@/modules/import/import-preview-dialog";
import { ImportStatusOverlay } from "@/modules/import/import-status-overlay";
import { useImportEvents } from "@/modules/import/use-import-events";
import { PropertyPanel } from "@/modules/layout/property-panel";
import { SurveyToolbar } from "@/modules/layout/toolbar";
import { SurveyStatusBar } from "@/modules/layout/status-bar";
import { CadImportActionsProvider } from "@/modules/import/cad-import-host";
import { AttributeTable } from "@/modules/attribute/attribute-table";
import { LayerPanel } from "@/modules/layer/layer-panel";
import { MapCanvas } from "@/modules/map/map-canvas";
import { ToastProvider } from "@/modules/notifications/toast-provider";
import { DevToolsPanel } from "@/modules/devtools/devtools-panel";
import { TaskQueuePanel } from "@/modules/notifications/task-queue-panel";
import { Dock, DockPanel } from "@survey/ui";
import {
  Panel as ResizePanel,
  PanelGroup,
  PanelResizeHandle,
} from "react-resizable-panels";
import { useAttributeStore, useProjectStore } from "@survey/core";
import { useViewportGuard } from "@/modules/layout/use-viewport-guard";

export function GisLayout() {
  const dockLayout = useProjectStore((s) => s.dockLayout);
  const projectId = useProjectStore((s) => s.id);
  const attributeOpen = useAttributeStore((s) => s.layerId !== null);
  const developerMode = useProjectStore((s) => s.settings.developerMode);
  useViewportGuard();
  useImportEvents();

  return (
    <CadImportActionsProvider>
    <Dock className="h-full">
      <ImportFileHost />
      <CrsWizardHost />
      <ImportStatusOverlay />
      <ImportPreviewDialog />
      <ToastProvider />
      <SurveyToolbar />
      <div className="flex min-h-0 flex-1 flex-col">
        <PanelGroup direction="horizontal" className="min-h-0 flex-1">
          {!dockLayout.leftSidebar.collapsed && (
            <>
              <ResizePanel
                defaultSize={20}
                minSize={15}
                className="min-w-[200px]"
              >
                <DockPanel>
                  <LayerPanel />
                </DockPanel>
              </ResizePanel>
              <PanelResizeHandle className="survey-resize-handle w-1" />
            </>
          )}
          <ResizePanel minSize={30}>
            <PanelGroup direction="vertical" className="min-h-0 h-full">
              <ResizePanel minSize={40} defaultSize={attributeOpen ? 70 : 100}>
                <DockPanel className="relative h-full">
                  <MapCanvas key={projectId ?? "no-project"} />
                </DockPanel>
              </ResizePanel>
              {attributeOpen && (
                <>
                  <PanelResizeHandle className="survey-resize-handle h-1" />
                  <ResizePanel defaultSize={30} minSize={15}>
                    <AttributeTable />
                  </ResizePanel>
                </>
              )}
            </PanelGroup>
          </ResizePanel>
          {!dockLayout.rightPanel.collapsed && (
            <>
              <PanelResizeHandle className="survey-resize-handle w-1" />
              <ResizePanel defaultSize={22} minSize={15} className="min-w-[200px]">
                <DockPanel>
                  <div className="flex h-full min-h-0 flex-col bg-[var(--survey-surface)]">
                    <div className="min-h-0 flex-1 overflow-hidden">
                      <PropertyPanel />
                    </div>
                    <TaskQueuePanel />
                    {developerMode ? <DevToolsPanel /> : null}
                  </div>
                </DockPanel>
              </ResizePanel>
            </>
          )}
        </PanelGroup>
        <SurveyStatusBar />
      </div>
    </Dock>
    </CadImportActionsProvider>
  );
}

/** @deprecated use GisLayout — kept for task traceability */
export function WorkspaceShell() {
  return <GisLayout />;
}
