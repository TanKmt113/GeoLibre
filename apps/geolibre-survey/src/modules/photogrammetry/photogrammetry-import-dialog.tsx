import { useSurveyServices } from "@/core/providers";
import { useNotificationStore, useProjectStore } from "@survey/core";
import {
  usePhotogrammetrySessionStore,
  type PhotogrammetryMission,
} from "@survey/photogrammetry";
import { Button, Dialog } from "@survey/ui";
import { CameraStationInspector } from "./camera-station-inspector";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";

export function PhotogrammetryImportDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { photogrammetry } = useSurveyServices();
  const addToast = useNotificationStore((s) => s.addToast);
  const updateLayer = useProjectStore((s) => s.updateLayer);
  const addLayer = useProjectStore((s) => s.addLayer);
  const clearSelection = usePhotogrammetrySessionStore((s) => s.clearSelection);
  const inputRef = useRef<HTMLInputElement>(null);
  const [mission, setMission] = useState<PhotogrammetryMission | null>(null);
  const [busy, setBusy] = useState(false);

  const onPick = () => inputRef.current?.click();

  const onFile = async (file: File | null) => {
    if (!file) return;
    setBusy(true);
    try {
      const layerId = addLayer("photogrammetry", file.name);
      const imported = await photogrammetry.importFromFile(layerId, file);
      setMission(imported);
      updateLayer(layerId, {
        metadata: {
          photogrammetryMissionId: imported.id,
          sourceUri: file.name,
          photoCount: imported.stations.length,
          flightLineCount: imported.flightLines.features.length,
          footprintCount: imported.footprints.features.length,
          statistics: imported.statistics,
        },
      });
      addToast(t("import.photogrammetry.success", { name: file.name }), "success");
    } catch (e) {
      addToast(
        e instanceof Error ? e.message : t("import.photogrammetry.failed"),
        "error",
      );
    } finally {
      setBusy(false);
    }
  };

  const handleClose = () => {
    setMission(null);
    clearSelection();
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      title={t("import.photogrammetry.title")}
      testId="photogrammetry-import-dialog"
      wide
    >
      <input
        ref={inputRef}
        type="file"
        accept=".geojson,.json,.csv"
        className="hidden"
        onChange={(e) => void onFile(e.target.files?.[0] ?? null)}
      />
      <div className="flex flex-col gap-4">
        <Button size="sm" onClick={onPick} disabled={busy}>
          {t("import.photogrammetry.pick")}
        </Button>
        {mission ? (
          <>
            <dl className="grid grid-cols-2 gap-2 text-sm">
              <dt className="text-[var(--survey-text-muted)]">
                {t("import.photogrammetry.photos")}
              </dt>
              <dd>{mission.stations.length}</dd>
              <dt className="text-[var(--survey-text-muted)]">
                {t("import.photogrammetry.flightLines")}
              </dt>
              <dd>{mission.flightLines.features.length}</dd>
              <dt className="text-[var(--survey-text-muted)]">
                {t("import.photogrammetry.footprints")}
              </dt>
              <dd>{mission.footprints.features.length}</dd>
            </dl>
            <CameraStationInspector layerId={mission.layerId} />
          </>
        ) : null}
        <div className="flex justify-end">
          <Button size="sm" variant="secondary" onClick={handleClose}>
            {t("common.cancel")}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
