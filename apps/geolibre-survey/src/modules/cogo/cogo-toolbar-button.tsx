import { CogoWorkspace } from "@/modules/cogo/cogo-workspace";
import { Button } from "@survey/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function CogoToolbarButton() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        size="sm"
        variant="secondary"
        onClick={() => setOpen(true)}
        data-testid="toolbar-cogo"
      >
        {t("cogo.toolbar", "COGO")}
      </Button>
      <CogoWorkspace open={open} onClose={() => setOpen(false)} />
    </>
  );
}
