import { CadLayerManagerPanel } from "@/modules/cad/cad-layer-manager";
import { Button, Dialog } from "@survey/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function CadLayerToolbarButton() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        size="sm"
        variant="secondary"
        onClick={() => setOpen(true)}
        data-testid="toolbar-cad-layers"
      >
        {t("cadLayer.toolbar", "CAD layers")}
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={t("cadLayer.title", "CAD layer manager")}
        testId="cad-layer-dialog"
        wide
      >
        <CadLayerManagerPanel />
      </Dialog>
    </>
  );
}
