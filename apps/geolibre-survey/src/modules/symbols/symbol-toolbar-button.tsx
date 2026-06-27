import { SymbolLibraryPanel } from "@/modules/symbols/symbol-library-panel";
import { Button, Dialog } from "@survey/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function SymbolToolbarButton() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        size="sm"
        variant="secondary"
        onClick={() => setOpen(true)}
        data-testid="toolbar-symbols"
      >
        {t("symbols.toolbar", "Symbols")}
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={t("symbols.title", "Symbol library")}
        testId="symbols-dialog"
        wide
      >
        <SymbolLibraryPanel />
      </Dialog>
    </>
  );
}
