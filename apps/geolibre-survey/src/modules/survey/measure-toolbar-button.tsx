import { MeasurementHistoryPanel } from "@/modules/survey/measurement-history-panel";
import { MeasureToolbar } from "@/modules/survey/measure-toolbar";
import { Button, Dialog } from "@survey/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function MeasureToolbarButton() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        size="sm"
        variant="secondary"
        onClick={() => setOpen(true)}
        data-testid="toolbar-measure"
      >
        {t("measure.toolbar", "Measure")}
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={t("measure.title", "Measure")}
        testId="measure-dialog"
        wide
        mapMode
      >
        <MeasureToolbar />
        <MeasurementHistoryPanel />
      </Dialog>
    </>
  );
}
