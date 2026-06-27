import { AnalysisWorkspaceHost } from "@/modules/analysis/analysis-workspace-host";
import { BatchTransformDialog } from "@/modules/coords/batch-transform-dialog";
import { CameraBookmarksPanel } from "@/modules/scene/camera-bookmarks-panel";
import { Layer3DManagerPanel } from "@/modules/layers/layer-3d-manager-panel";
import { Measure3dToolbar } from "@/modules/measure3d/measure3d-toolbar";
import { HistogramPanel } from "@/modules/raster/histogram-panel";
import { RasterAnalysisPanel } from "@/modules/raster/raster-analysis-panel";
import { TerrainAnalysisPanel } from "@/modules/terrain/terrain-analysis-panel";
import { VolumeAnalysisPanel } from "@/modules/measure3d/volume-analysis-panel";
import { CadLayerManagerPanel } from "@/modules/cad/cad-layer-manager";
import { CogoWorkspace } from "@/modules/cogo/cogo-workspace";
import { EditToolbar } from "@/modules/editor/edit-toolbar";
import { SnapSettings } from "@/modules/editor/snap-settings";
import { ExportWizard } from "@/modules/export/export-wizard";
import { LabelRulesPanel } from "@/modules/labels/label-rules-panel";
import { MeasurementHistoryPanel } from "@/modules/survey/measurement-history-panel";
import { MeasureToolbar } from "@/modules/survey/measure-toolbar";
import { ParcelEditorPanel } from "@/modules/parcel/parcel-editor-panel";
import { GeometryToolsPanel } from "@/modules/processing/geometry-tools-panel";
import { ValidationReportPanel } from "@/modules/processing/validation-report-panel";
import { PrintComposer } from "@/modules/print/print-composer";
import { ReportWizard } from "@/modules/reports/report-wizard";
import { SymbolLibraryPanel } from "@/modules/symbols/symbol-library-panel";
import { TopologyToolsPanel } from "@/modules/topology/topology-tools-panel";
import { Button, Dialog } from "@survey/ui";
import { useTranslation } from "react-i18next";

export type SurveyWorkspaceTool =
  | "cogo"
  | "cadLayers"
  | "labels"
  | "symbols"
  | "measure"
  | "parcel"
  | "edit"
  | "geometry"
  | "topology"
  | "validation"
  | "print"
  | "report"
  | "export"
  | "batchTransform"
  | "sceneBookmarks"
  | "layer3d"
  | "measure3d"
  | "rasterAnalysis"
  | "terrainAnalysis"
  | "analysis";

export function SurveyWorkspaceHost({
  tool,
  onClose,
}: {
  tool: SurveyWorkspaceTool | null;
  onClose: () => void;
}) {
  const { t } = useTranslation();

  return (
    <>
      <CogoWorkspace open={tool === "cogo"} onClose={onClose} />
      <BatchTransformDialog open={tool === "batchTransform"} onClose={onClose} />
      <ExportWizard open={tool === "export"} onClose={onClose} />
      <ReportWizard open={tool === "report"} onClose={onClose} />

      <Dialog
        open={tool === "cadLayers"}
        onClose={onClose}
        title={t("cadLayer.title")}
        testId="cad-layer-dialog"
        wide
      >
        <CadLayerManagerPanel />
      </Dialog>

      <Dialog
        open={tool === "labels"}
        onClose={onClose}
        title={t("labels.title")}
        testId="labels-dialog"
        wide
      >
        <LabelRulesPanel />
      </Dialog>

      <Dialog
        open={tool === "symbols"}
        onClose={onClose}
        title={t("symbols.title")}
        testId="symbols-dialog"
        wide
      >
        <SymbolLibraryPanel />
      </Dialog>

      <Dialog
        open={tool === "measure"}
        onClose={onClose}
        title={t("measure.title")}
        testId="measure-dialog"
        wide
        mapMode
      >
        <div className="space-y-1">
          <MeasureToolbar />
          <MeasurementHistoryPanel />
        </div>
      </Dialog>

      <Dialog
        open={tool === "parcel"}
        onClose={onClose}
        title={t("parcel.title")}
        testId="parcel-dialog"
        wide
      >
        <ParcelEditorPanel />
      </Dialog>

      <Dialog
        open={tool === "edit"}
        onClose={onClose}
        title={t("edit.title")}
        testId="edit-dialog"
        wide
      >
        <EditToolbar />
        <div className="mt-4">
          <SnapSettings />
        </div>
      </Dialog>

      <Dialog
        open={tool === "topology"}
        onClose={onClose}
        title={t("topology.title")}
        testId="topology-dialog"
        wide
      >
        <TopologyToolsPanel />
      </Dialog>

      <Dialog
        open={tool === "print"}
        onClose={onClose}
        title={t("print.title")}
        testId="print-dialog"
        wide
      >
        <PrintComposer />
      </Dialog>

      {tool === "geometry" ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="presentation"
          onClick={onClose}
        >
          <div
            className="max-h-[90vh] w-full max-w-md overflow-auto rounded-lg bg-[var(--survey-panel)] p-4 shadow-lg"
            role="dialog"
            onClick={(e) => e.stopPropagation()}
          >
            <GeometryToolsPanel />
            <div className="mt-4 flex justify-end">
              <Button size="sm" variant="secondary" onClick={onClose}>
                {t("common.cancel")}
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {tool === "validation" ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="presentation"
          onClick={onClose}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-auto rounded-lg bg-[var(--survey-panel)] p-4 shadow-lg"
            role="dialog"
            data-testid="validation-dialog"
            onClick={(e) => e.stopPropagation()}
          >
            <ValidationReportPanel />
            <div className="mt-4 flex justify-end">
              <Button size="sm" variant="secondary" onClick={onClose}>
                {t("common.cancel")}
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      <Dialog
        open={tool === "sceneBookmarks"}
        onClose={onClose}
        title={t("scene.bookmarks.title")}
        testId="scene-bookmarks-dialog"
        mapMode
      >
        <CameraBookmarksPanel />
      </Dialog>

      <Dialog
        open={tool === "layer3d"}
        onClose={onClose}
        title={t("layer3d.manager.title")}
        testId="layer-3d-manager-dialog"
        mapMode
        wide
      >
        <Layer3DManagerPanel />
      </Dialog>

      <Dialog
        open={tool === "measure3d"}
        onClose={onClose}
        title={t("measure3d.title")}
        testId="measure3d-dialog"
        mapMode
        wide
      >
        <div className="space-y-4">
          <Measure3dToolbar />
          <VolumeAnalysisPanel />
          <MeasurementHistoryPanel />
        </div>
      </Dialog>

      <AnalysisWorkspaceHost open={tool === "analysis"} onClose={onClose} />

      <Dialog
        onClose={onClose}
        title={t("raster.analysis.title")}
        testId="raster-analysis-dialog"
        mapMode
        wide
      >
        <div className="space-y-6">
          <RasterAnalysisPanel />
          <HistogramPanel />
        </div>
      </Dialog>

      <Dialog
        open={tool === "terrainAnalysis"}
        onClose={onClose}
        title={t("terrain.analysis.title")}
        testId="terrain-analysis-dialog"
        mapMode
        wide
      >
        <TerrainAnalysisPanel />
      </Dialog>
    </>
  );
}
