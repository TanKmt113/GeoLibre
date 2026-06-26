import { ExportWizard } from "@/modules/export/export-wizard";
import { Button } from "@survey/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function ExportToolbarButton() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        size="sm"
        variant="secondary"
        onClick={() => setOpen(true)}
        data-testid="toolbar-export"
      >
        {t("export.toolbar", "Export")}
      </Button>
      <ExportWizard open={open} onClose={() => setOpen(false)} />
    </>
  );
}
