import { useSurveyServices } from "@/core/providers";
import { useLidarStore, useNotificationStore, useProjectStore } from "@survey/core";
import { isLikelyGeographicBounds } from "@survey/lidar";
import type { PointCloudDataset } from "@survey/lidar";
import { Button, Dialog } from "@survey/ui";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";

export function LidarImportDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { lidar, bus } = useSurveyServices();
  const addToast = useNotificationStore((s) => s.addToast);
  const updateLayer = useProjectStore((s) => s.updateLayer);
  const addLayer = useProjectStore((s) => s.addLayer);
  const upsertDataset = useLidarStore((s) => s.upsertDataset);
  const setActiveLayer = useLidarStore((s) => s.setActiveLayer);
  const inputRef = useRef<HTMLInputElement>(null);
  const [dataset, setDataset] = useState<PointCloudDataset | null>(null);
  const [busy, setBusy] = useState(false);
  const [crsWarning, setCrsWarning] = useState(false);

  const onPick = () => inputRef.current?.click();

  const handleClose = () => {
    setDataset(null);
    setCrsWarning(false);
    if (inputRef.current) inputRef.current.value = "";
    onClose();
  };

  const onFile = async (file: File | null) => {
    if (!file) return;
    setBusy(true);
    setDataset(null);
    setCrsWarning(false);
    try {
      const layerId = addLayer("pointcloud", file.name);
      const opened = await lidar.open({
        sourceUri: file,
        layerId,
        name: file.name,
      });
      setDataset(opened);
      setCrsWarning(!isLikelyGeographicBounds(opened.bounds));
      updateLayer(layerId, {
        metadata: {
          lidarDatasetId: opened.id,
          sourceUri: file.name,
          bounds: opened.bounds,
          format: opened.format,
          pointCount: opened.pointCount,
          stats: {
            bounds: [
              opened.bounds[0],
              opened.bounds[1],
              opened.bounds[3],
              opened.bounds[4],
            ],
          },
        },
      });
      upsertDataset({
        id: opened.id,
        layerId,
        sourceUri: file.name,
        format: opened.format,
        status: "completed",
        pointCount: opened.pointCount,
        bounds: {
          minX: opened.bounds[0],
          minY: opened.bounds[1],
          minZ: opened.bounds[2],
          maxX: opened.bounds[3],
          maxY: opened.bounds[4],
          maxZ: opened.bounds[5],
        },
      });
      setActiveLayer(layerId);
      bus.publish("layer.added", { layerId, type: "pointcloud" });
      addToast(t("import.lidar.success", { name: file.name }), "success");
    } catch (e) {
      addToast(
        e instanceof Error ? e.message : t("import.lidar.failed"),
        "error",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      title={t("import.lidar.title")}
      testId="lidar-import-dialog"
      wide
    >
      <input
        ref={inputRef}
        type="file"
        accept=".las,.laz,.copc.laz"
        className="hidden"
        onChange={(e) => void onFile(e.target.files?.[0] ?? null)}
      />
      <div className="flex flex-col gap-3">
        {!dataset ? (
          <Button size="sm" onClick={onPick} disabled={busy}>
            {busy ? t("import.lidar.loading") : t("import.lidar.pick")}
          </Button>
        ) : null}
        {dataset ? (
          <>
            <p className="text-sm font-medium text-green-700" data-testid="lidar-import-success">
              {t("import.lidar.ready")}
            </p>
            <dl className="grid grid-cols-2 gap-2 text-sm">
              <dt className="text-[var(--survey-text-muted)]">{t("import.lidar.points")}</dt>
              <dd>{dataset.pointCount.toLocaleString()}</dd>
              <dt className="text-[var(--survey-text-muted)]">{t("import.lidar.format")}</dt>
              <dd>{dataset.format}</dd>
            </dl>
            {crsWarning ? (
              <p
                className="rounded border border-amber-300 bg-amber-50 p-2 text-xs text-amber-900"
                data-testid="lidar-crs-warning"
              >
                {t("import.lidar.crsWarning")}
              </p>
            ) : (
              <p className="text-xs text-[var(--survey-text-muted)]">
                {t("import.lidar.viewHint")}
              </p>
            )}
          </>
        ) : null}
        <div className="flex justify-end gap-2">
          {dataset ? (
            <Button size="sm" onClick={handleClose} data-testid="lidar-import-done">
              {t("import.lidar.done")}
            </Button>
          ) : (
            <Button size="sm" variant="secondary" onClick={handleClose}>
              {t("common.cancel")}
            </Button>
          )}
        </div>
      </div>
    </Dialog>
  );
}
