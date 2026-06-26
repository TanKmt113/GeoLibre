import { useRef, useState } from "react";
import { DxfImportOptionsDialog } from "@/modules/cad/dxf-import-options";
import { useSurveyServices } from "@/core/providers";
import { useNotificationStore } from "@survey/core";
import { Button } from "@survey/ui";
import { useTranslation } from "react-i18next";

/** Add Data menu — CAD/DXF import entry point. */
export function AddDataMenu() {
  const { t } = useTranslation();
  const { cad } = useSurveyServices();
  const addToast = useNotificationStore((s) => s.addToast);
  const inputRef = useRef<HTMLInputElement>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const onPickDxf = () => inputRef.current?.click();

  const onFileChange = (file: File | undefined) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".dxf")) {
      addToast(t("cad.import.invalidExtension", "Select a .dxf file"), "warning");
      return;
    }
    setPendingFile(file);
    setDialogOpen(true);
  };

  const runImport = async (options: {
    expandBlocks: boolean;
    encoding: "utf-8" | "auto";
  }) => {
    if (!pendingFile) return;
    setDialogOpen(false);
    try {
      const buffer = await pendingFile.arrayBuffer();
      await cad.importDxf(buffer, {
        fileName: pendingFile.name,
        expandBlocks: options.expandBlocks,
        encoding: options.encoding,
      });
      addToast(t("cad.import.success", "DXF imported"), "success");
    } catch (e) {
      addToast(
        e instanceof Error ? e.message : t("cad.import.failed", "DXF import failed"),
        "error",
      );
    } finally {
      setPendingFile(null);
    }
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept=".dxf"
        className="sr-only"
        data-testid="dxf-file-input"
        onChange={(e) => {
          onFileChange(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <Button size="sm" variant="secondary" onClick={onPickDxf} data-testid="add-data-dxf">
        {t("cad.import.menu", "DXF")}
      </Button>
      <DxfImportOptionsDialog
        open={dialogOpen}
        fileName={pendingFile?.name ?? null}
        onClose={() => {
          setDialogOpen(false);
          setPendingFile(null);
        }}
        onConfirm={(opts) => void runImport(opts)}
      />
    </>
  );
}
