import { PropertyPanel } from "@/modules/layout/property-panel";
import { SurveyToolbar } from "@/modules/layout/toolbar";
import { SurveyStatusBar } from "@/modules/layout/status-bar";
import { LayerPanel } from "@/modules/layer/layer-panel";
import { MapCanvas } from "@/modules/map/map-canvas";
import { ToastProvider } from "@/modules/notifications/toast-provider";
import { TaskQueuePanel } from "@/modules/notifications/task-queue-panel";
import { Dock, DockPanel } from "@survey/ui";
import {
  Panel as ResizePanel,
  PanelGroup,
  PanelResizeHandle,
} from "react-resizable-panels";
import { useProjectStore } from "@survey/core";
import { useViewportGuard } from "@/modules/layout/use-viewport-guard";

export function GisLayout() {
  const dockLayout = useProjectStore((s) => s.dockLayout);
  useViewportGuard();

  return (
    <Dock className="h-full">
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
              <PanelResizeHandle className="w-1 bg-[var(--survey-border)]" />
            </>
          )}
          <ResizePanel minSize={30}>
            <DockPanel className="relative">
              <MapCanvas />
              <ToastProvider />
            </DockPanel>
          </ResizePanel>
          {!dockLayout.rightPanel.collapsed && (
            <>
              <PanelResizeHandle className="w-1 bg-[var(--survey-border)]" />
              <ResizePanel defaultSize={22} minSize={15} className="min-w-[200px]">
                <DockPanel>
                  <div className="flex h-full flex-col">
                    <PropertyPanel />
                    <TaskQueuePanel />
                  </div>
                </DockPanel>
              </ResizePanel>
            </>
          )}
        </PanelGroup>
        <SurveyStatusBar />
      </div>
    </Dock>
  );
}

/** @deprecated use GisLayout — kept for task traceability */
export function WorkspaceShell() {
  return <GisLayout />;
}
