import { BatchTransformDialog } from "@/modules/coords/batch-transform-dialog";
import { Button } from "@survey/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function BatchTransformToolbarButton() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        size="sm"
        variant="ghost"
        onClick={() => setOpen(true)}
        data-testid="toolbar-batch-transform"
      >
        {t("coords.batchShort", "Transform")}
      </Button>
      <BatchTransformDialog open={open} onClose={() => setOpen(false)} />
    </>
  );
}
