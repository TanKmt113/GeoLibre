import { useSurveyServices } from "@/core/providers";
import { useNotificationStore, useProjectStore } from "@survey/core";
import { Button, Dialog } from "@survey/ui";
import type { COGSource } from "@survey/raster";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { CogMetadataPanel } from "./cog-metadata-panel";

export function CogImportDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { raster } = useSurveyServices();
  const addToast = useNotificationStore((s) => s.addToast);
  const updateLayer = useProjectStore((s) => s.updateLayer);
  const addLayer = useProjectStore((s) => s.addLayer);
  const inputRef = useRef<HTMLInputElement>(null);
  const [source, setSource] = useState<COGSource | null>(null);
  const [busy, setBusy] = useState(false);

  const onPick = () => inputRef.current?.click();

  const onFile = async (file: File | null) => {
    if (!file) return;
    setBusy(true);
    try {
      const meta = await raster.open(file);
      setSource(meta);
      const layerId = addLayer("cog-raster", file.name);
      updateLayer(layerId, {
        metadata: {
          cogSourceId: meta.id,
          sourceUri: file.name,
          bounds: meta.bounds,
          bands: meta.bands,
          width: meta.width,
          height: meta.height,
          overviews: meta.overviews,
        },
      });
      addToast(t("import.cog.success", { name: file.name }), "success");
    } catch (e) {
      addToast(
        e instanceof Error ? e.message : t("import.cog.failed"),
        "error",
      );
    } finally {
      setBusy(false);
    }
  };

  const handleClose = () => {
    setSource(null);
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      title={t("import.cog.title")}
      testId="cog-import-dialog"
      wide
    >
      <input
        ref={inputRef}
        type="file"
        accept=".tif,.tiff,.cog"
        className="hidden"
        onChange={(e) => void onFile(e.target.files?.[0] ?? null)}
      />
      <div className="flex flex-col gap-3">
        <Button size="sm" onClick={onPick} disabled={busy}>
          {t("import.cog.pick")}
        </Button>
        {source ? <CogMetadataPanel source={source} /> : null}
        <div className="flex justify-end">
          <Button size="sm" variant="secondary" onClick={handleClose}>
            {t("common.cancel")}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
