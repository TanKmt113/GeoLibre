import {
  createContext,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { DxfImportOptionsDialog } from "@/modules/cad/dxf-import-options";
import { useSurveyServices } from "@/core/providers";
import { useNotificationStore } from "@survey/core";
import { DwgAdapterError } from "@survey/cad";
import { useTranslation } from "react-i18next";

const CadImportActionsContext = createContext<{
  pickDxf: () => void;
  pickDwg: () => void;
} | null>(null);

/** Hidden CAD file inputs — triggers live in the toolbar Data menu. */
export function CadImportActionsProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const { cad, dwgRegistry } = useSurveyServices();
  const addToast = useNotificationStore((s) => s.addToast);
  const dxfInputRef = useRef<HTMLInputElement>(null);
  const dwgInputRef = useRef<HTMLInputElement>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [pendingFormat, setPendingFormat] = useState<"dxf" | "dwg">("dxf");
  const [dialogOpen, setDialogOpen] = useState(false);

  const pickDxf = () => dxfInputRef.current?.click();
  const pickDwg = () => dwgInputRef.current?.click();

  const onDxfChange = (file: File | undefined) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".dxf")) {
      addToast(t("cad.import.invalidExtension"), "warning");
      return;
    }
    setPendingFile(file);
    setDialogOpen(true);
  };

  const runDxfImport = async (options: {
    expandBlocks: boolean;
    encoding: "utf-8" | "auto";
  }) => {
    if (!pendingFile) return;
    setDialogOpen(false);
    const file = pendingFile;
    const format = pendingFormat;
    setPendingFile(null);
    setPendingFormat("dxf");
    try {
      const buffer = await file.arrayBuffer();
      if (format === "dwg") {
        const configured = dwgRegistry.list().find((a) => a.configured);
        await cad.importDwg(buffer, {
          fileName: file.name,
          adapterId: configured?.id,
          expandBlocks: options.expandBlocks,
          encoding: options.encoding,
        });
        addToast(t("cad.dwg.importSuccess"), "success");
        return;
      }
      await cad.importDxf(buffer, {
        fileName: file.name,
        expandBlocks: options.expandBlocks,
        encoding: options.encoding,
      });
      addToast(t("cad.import.success"), "success");
    } catch (e) {
      if (format === "dwg") {
        if (e instanceof DwgAdapterError && e.code === "DWG_ADAPTER_NOT_CONFIGURED") {
          addToast(t("cad.dwg.notConfigured"), "warning");
          return;
        }
        addToast(
          e instanceof Error ? e.message : t("cad.dwg.importFailed"),
          "error",
        );
        return;
      }
      addToast(
        e instanceof Error ? e.message : t("cad.import.failed"),
        "error",
      );
    }
  };

  return (
    <CadImportActionsContext.Provider value={{ pickDxf, pickDwg }}>
      <input
        ref={dxfInputRef}
        type="file"
        accept=".dxf"
        className="sr-only"
        data-testid="dxf-file-input"
        onChange={(e) => {
          onDxfChange(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <input
        ref={dwgInputRef}
        type="file"
        accept=".dwg"
        className="sr-only"
        data-testid="dwg-file-input"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          if (!file.name.toLowerCase().endsWith(".dwg")) {
            addToast(t("cad.import.invalidExtension"), "warning");
            return;
          }
          setPendingFile(file);
          setPendingFormat("dwg");
          setDialogOpen(true);
        }}
      />
      <DxfImportOptionsDialog
        open={dialogOpen}
        fileName={pendingFile?.name ?? null}
        format={pendingFormat}
        onClose={() => {
          setDialogOpen(false);
          setPendingFile(null);
          setPendingFormat("dxf");
        }}
        onConfirm={(opts) => void runDxfImport(opts)}
      />
      {children}
    </CadImportActionsContext.Provider>
  );
}

export function useCadImportActions() {
  const ctx = useContext(CadImportActionsContext);
  if (!ctx) {
    throw new Error("useCadImportActions outside CadImportActionsProvider");
  }
  return ctx;
}
