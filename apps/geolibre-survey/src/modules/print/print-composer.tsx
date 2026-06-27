import { useSurveyServices } from "@/core/providers";
import { LayoutElementPreview, GridOverlayPreview } from "@/modules/print/layout-elements";
import {
  useNotificationStore,
  useProjectStore,
} from "@survey/core";
import type { LayoutElement, PageSizePreset, PrintLayout } from "@survey/print";
import { PAGE_SIZE_MM, resolvePageSizeMm } from "@survey/print";
import { Button, FieldRow, Inspector, InspectorSection } from "@survey/ui";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

const PAGE_PRESETS: PageSizePreset[] = ["A4", "A3", "A2", "A1", "A0"];

export function PrintComposer() {
  const { t } = useTranslation();
  const { print } = useSurveyServices();
  const addToast = useNotificationStore((s) => s.addToast);
  const mapView = useProjectStore((s) => s.mapView);
  const printLayouts = useProjectStore((s) => s.printLayouts);
  const upsertPrintLayout = useProjectStore((s) => s.upsertPrintLayout);
  const allLayers = useProjectStore((s) => s.layers);
  const vectorLayerIds = useMemo(
    () => allLayers.filter((l) => l.type === "vector").map((l) => l.id),
    [allLayers],
  );

  const [layoutId, setLayoutId] = useState<string>("");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [customW, setCustomW] = useState(297);
  const [customH, setCustomH] = useState(420);
  const [useCustomSize, setUseCustomSize] = useState(false);

  const layout = useMemo(
    () => printLayouts.find((l) => l.id === layoutId) as PrintLayout | undefined,
    [printLayouts, layoutId],
  );

  useEffect(() => {
    if (layoutId || printLayouts.length === 0) return;
    setLayoutId(printLayouts[0]!.id);
  }, [printLayouts, layoutId]);

  const createLayout = () => {
    const created = print.engine.createLayout({
      name: t("print.defaultName", "Survey layout"),
      pageSize: "A3",
      mapFrame: {
        center: mapView.center,
        zoom: mapView.zoom,
        rotation: mapView.bearing,
        crs: "wgs84",
      },
      crsDisplay: "VN-2000",
    });
    upsertPrintLayout(created as Parameters<typeof upsertPrintLayout>[0]);
    setLayoutId(created.id);
  };

  const syncMapView = () => {
    if (!layout) return;
    const next = print.engine.updateLayout(layout.id, {
      mapFrame: {
        center: mapView.center,
        zoom: mapView.zoom,
        rotation: mapView.bearing,
        crs: "wgs84",
      },
    });
    upsertPrintLayout(next as Parameters<typeof upsertPrintLayout>[0]);
    addToast(t("print.mapSynced", "Map view synced to layout"), "success");
  };

  const updateLayout = (patch: Partial<PrintLayout>) => {
    if (!layout) return;
    const next = print.engine.updateLayout(layout.id, patch);
    upsertPrintLayout(next as Parameters<typeof upsertPrintLayout>[0]);
  };

  const runPreview = async () => {
    if (!layout) return;
    try {
      const url = await print.engine.preview(layout.id);
      setPreviewUrl(url);
    } catch (e) {
      addToast(e instanceof Error ? e.message : t("print.previewFailed"), "error");
    }
  };

  const runExport = async () => {
    if (!layout) return;
    setExporting(true);
    try {
      const pageSize = useCustomSize
        ? { widthMm: customW, heightMm: customH }
        : layout.pageSize;
      const blob = await print.engine.exportPdf(layout.id, { pageSize, dpi: layout.dpi });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${layout.name.replace(/\s+/g, "-").toLowerCase()}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      addToast(t("print.exportDone", "PDF exported"), "success");
    } catch (e) {
      addToast(e instanceof Error ? e.message : t("print.exportFailed"), "error");
    } finally {
      setExporting(false);
    }
  };

  const pageDims = layout
    ? resolvePageSizeMm(
        useCustomSize ? { widthMm: customW, heightMm: customH } : layout.pageSize,
      )
    : PAGE_SIZE_MM.A3;

  return (
    <Inspector>
      <InspectorSection title={t("print.title", "Print composer")}>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={createLayout} data-testid="print-new-layout">
            {t("print.newLayout", "New layout")}
          </Button>
          {layout && (
            <>
              <Button size="sm" variant="secondary" onClick={syncMapView}>
                {t("print.syncMap", "Use current map")}
              </Button>
              <Button size="sm" variant="secondary" onClick={() => void runPreview()}>
                {t("print.preview", "Preview")}
              </Button>
              <Button
                size="sm"
                variant="primary"
                disabled={exporting}
                onClick={() => void runExport()}
                data-testid="print-export-pdf"
              >
                {exporting ? t("print.exporting", "Exporting…") : t("print.exportPdf", "Export PDF")}
              </Button>
            </>
          )}
        </div>
      </InspectorSection>

      {layout && (
        <>
          <InspectorSection title={t("print.layoutSettings", "Layout")}>
            <FieldRow label={t("print.layoutName", "Name")}>
              <input
                className="survey-input w-full"
                value={layout.name}
                onChange={(e) => updateLayout({ name: e.target.value })}
              />
            </FieldRow>
            <FieldRow label={t("print.pageSize", "Page size")}>
              <select
                className="survey-input w-full"
                value={useCustomSize ? "custom" : (layout.pageSize as string)}
                onChange={(e) => {
                  if (e.target.value === "custom") {
                    setUseCustomSize(true);
                  } else {
                    setUseCustomSize(false);
                    updateLayout({ pageSize: e.target.value as PageSizePreset });
                  }
                }}
              >
                {PAGE_PRESETS.map((p) => (
                  <option key={p} value={p}>
                    {p} ({PAGE_SIZE_MM[p].widthMm}×{PAGE_SIZE_MM[p].heightMm} mm)
                  </option>
                ))}
                <option value="custom">{t("print.customSize", "Custom")}</option>
              </select>
            </FieldRow>
            {useCustomSize && (
              <div className="grid grid-cols-2 gap-2">
                <FieldRow label={t("print.widthMm", "Width (mm)")}>
                  <input
                    type="number"
                    className="survey-input w-full"
                    value={customW}
                    onChange={(e) => setCustomW(Number(e.target.value))}
                  />
                </FieldRow>
                <FieldRow label={t("print.heightMm", "Height (mm)")}>
                  <input
                    type="number"
                    className="survey-input w-full"
                    value={customH}
                    onChange={(e) => setCustomH(Number(e.target.value))}
                  />
                </FieldRow>
              </div>
            )}
            <FieldRow label={t("print.crsDisplay", "CRS display")}>
              <input
                className="survey-input w-full"
                value={layout.crsDisplay}
                onChange={(e) => updateLayout({ crsDisplay: e.target.value })}
              />
            </FieldRow>
            <FieldRow label={t("print.dpi", "DPI")}>
              <input
                type="number"
                className="survey-input w-full"
                value={layout.dpi}
                onChange={(e) => updateLayout({ dpi: Number(e.target.value) })}
              />
            </FieldRow>
          </InspectorSection>

          <InspectorSection title={t("print.elements", "Layout elements")}>
            {layout.elements.map((el, idx) => (
              <div key={`${el.type}-${idx}`} className="mb-2 rounded border border-[var(--survey-border-subtle)] p-2">
                <div className="mb-1 text-xs font-medium uppercase text-[var(--survey-text-muted)]">
                  {el.type}
                </div>
                <LayoutElementPreview element={el as LayoutElement} mapFrame={layout.mapFrame} />
                {el.type === "legend" && (
                  <select
                    multiple
                    className="survey-input mt-2 w-full text-xs"
                    value={el.layerIds}
                    onChange={(e) => {
                      const layerIds = [...e.target.selectedOptions].map((o) => o.value);
                      const elements = layout.elements.map((item, i) =>
                        i === idx && item.type === "legend" ? { ...item, layerIds } : item,
                      );
                      updateLayout({ elements: elements as LayoutElement[] });
                    }}
                  >
                    {vectorLayerIds.map((id) => (
                      <option key={id} value={id}>
                        {useProjectStore.getState().layers.find((l) => l.id === id)?.name ?? id}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            ))}
          </InspectorSection>

          <InspectorSection title={t("print.sheetPreview", "Sheet preview")}>
            <div
              className="relative mx-auto overflow-hidden rounded border border-[var(--survey-border)] bg-white"
              style={{
                width: `${Math.min(280, pageDims.widthMm * 0.6)}px`,
                height: `${Math.min(400, pageDims.heightMm * 0.6)}px`,
              }}
            >
              {previewUrl ? (
                <img src={previewUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-gray-400">
                  {t("print.previewHint", "Click Preview to capture map")}
                </div>
              )}
              {layout.elements
                .filter((e) => e.type === "grid")
                .map((el, i) =>
                  el.type === "grid" ? (
                    <GridOverlayPreview
                      key={i}
                      mapFrame={layout.mapFrame}
                      intervalM={el.intervalM}
                      labelFormat={el.labelFormat}
                    />
                  ) : null,
                )}
            </div>
          </InspectorSection>
        </>
      )}
    </Inspector>
  );
}
