import { useState } from "react";
import { Button, Dialog } from "@survey/ui";
import { useTranslation } from "react-i18next";

export interface DxfImportOptionsState {
  expandBlocks: boolean;
  encoding: "utf-8" | "auto";
}

const DEFAULT_OPTIONS: DxfImportOptionsState = {
  expandBlocks: true,
  encoding: "auto",
};

interface DxfImportOptionsDialogProps {
  open: boolean;
  fileName: string | null;
  format?: "dxf" | "dwg";
  onClose: () => void;
  onConfirm: (options: DxfImportOptionsState) => void;
}

export function DxfImportOptionsDialog({
  open,
  fileName,
  format = "dxf",
  onClose,
  onConfirm,
}: DxfImportOptionsDialogProps) {
  const { t } = useTranslation();
  const [options, setOptions] = useState<DxfImportOptionsState>(DEFAULT_OPTIONS);

  const title =
    format === "dwg"
      ? t("cad.dwg.importTitle", "Import DWG")
      : t("cad.import.title", "Import DXF");

  return (
    <Dialog
      open={open}
      title={title}
      onClose={onClose}
      testId="dxf-import-dialog"
      footer={
        <>
          <Button size="sm" variant="ghost" onClick={onClose}>
            {t("common.cancel", "Cancel")}
          </Button>
          <Button
            size="sm"
            disabled={!fileName}
            onClick={() => onConfirm(options)}
            data-testid="dxf-import-confirm"
          >
            {t("cad.import.confirm", "Import")}
          </Button>
        </>
      }
    >
      <p className="mb-3 text-sm text-muted-foreground">
        {fileName ?? t("cad.import.noFile", "No file selected")}
      </p>
      <label className="mb-2 flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={options.expandBlocks}
          onChange={(e) =>
            setOptions((o) => ({ ...o, expandBlocks: e.target.checked }))
          }
        />
        {t("cad.import.expandBlocks", "Expand block inserts")}
      </label>
    </Dialog>
  );
}
