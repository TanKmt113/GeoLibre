import { useSurveyServices } from "@/core/providers";
import { useNotificationStore, useProjectStore, useTerrainStore } from "@survey/core";
import { Button, Dialog } from "@survey/ui";
import type { TerrainModel } from "@survey/terrain";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";

export function TerrainImportDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { terrain } = useSurveyServices();
  const addToast = useNotificationStore((s) => s.addToast);
  const updateLayer = useProjectStore((s) => s.updateLayer);
  const addLayer = useProjectStore((s) => s.addLayer);
  const upsertModel = useTerrainStore((s) => s.upsertModel);
  const inputRef = useRef<HTMLInputElement>(null);
  const [model, setModel] = useState<TerrainModel | null>(null);
  const [busy, setBusy] = useState(false);

  const onPick = () => inputRef.current?.click();

  const onFile = async (file: File | null) => {
    if (!file) return;
    setBusy(true);
    try {
      const opened = await terrain.open({ uri: file, name: file.name });
      setModel(opened);
      const layerId = addLayer("terrain", file.name);
      updateLayer(layerId, {
        metadata: {
          terrainSourceId: opened.id,
          sourceUri: file.name,
          bounds: opened.bounds,
          verticalExaggeration: opened.verticalExaggeration,
          resolutionM: opened.resolutionM,
          stats: { bounds: opened.bounds },
        },
      });
      upsertModel({
        id: opened.id,
        layerId,
        kind: "dem",
        sourceUri: file.name,
        status: "completed",
        resolution: opened.resolutionM,
        elevationOffset: 0,
        derivative: "none",
      });
      addToast(t("import.terrain.success", { name: file.name }), "success");
    } catch (e) {
      addToast(
        e instanceof Error ? e.message : t("import.terrain.failed"),
        "error",
      );
    } finally {
      setBusy(false);
    }
  };

  const handleClose = () => {
    setModel(null);
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      title={t("import.terrain.title")}
      testId="terrain-import-dialog"
      wide
    >
      <input
        ref={inputRef}
        type="file"
        accept=".tif,.tiff"
        className="hidden"
        onChange={(e) => void onFile(e.target.files?.[0] ?? null)}
      />
      <div className="flex flex-col gap-3">
        <Button size="sm" onClick={onPick} disabled={busy}>
          {t("import.terrain.pick")}
        </Button>
        {model ? (
          <dl className="grid grid-cols-2 gap-2 text-sm">
            <dt className="text-[var(--survey-text-muted)]">{t("import.terrain.resolution")}</dt>
            <dd>{model.resolutionM.toFixed(2)} m</dd>
            <dt className="text-[var(--survey-text-muted)]">{t("import.terrain.bounds")}</dt>
            <dd className="font-mono text-xs">{model.bounds.map((v) => v.toFixed(4)).join(", ")}</dd>
          </dl>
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
