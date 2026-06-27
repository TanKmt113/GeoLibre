import { ReportWizard } from "@/modules/reports/report-wizard";
import { Button } from "@survey/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function ReportToolbarButton() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        size="sm"
        variant="secondary"
        onClick={() => setOpen(true)}
        data-testid="toolbar-report"
      >
        {t("report.toolbar", "Reports")}
      </Button>
      <ReportWizard open={open} onClose={() => setOpen(false)} />
    </>
  );
}
