import { LabelRulesPanel } from "@/modules/labels/label-rules-panel";
import { Button, Dialog } from "@survey/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function LabelToolbarButton() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        size="sm"
        variant="secondary"
        onClick={() => setOpen(true)}
        data-testid="toolbar-labels"
      >
        {t("labels.toolbar", "Labels")}
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={t("labels.title", "Label rules")}
        testId="labels-dialog"
        wide
      >
        <LabelRulesPanel />
      </Dialog>
    </>
  );
}
