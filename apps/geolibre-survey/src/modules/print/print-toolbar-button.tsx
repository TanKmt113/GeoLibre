import { PrintComposer } from "@/modules/print/print-composer";
import { Button, Dialog } from "@survey/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function PrintToolbarButton() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        size="sm"
        variant="secondary"
        onClick={() => setOpen(true)}
        data-testid="toolbar-print"
      >
        {t("print.toolbar", "Print")}
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={t("print.title", "Print composer")}
        testId="print-dialog"
        wide
      >
        <PrintComposer />
      </Dialog>
    </>
  );
}
