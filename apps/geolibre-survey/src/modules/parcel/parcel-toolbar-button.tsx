import { ParcelEditorPanel } from "@/modules/parcel/parcel-editor-panel";
import { Button, Dialog } from "@survey/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function ParcelToolbarButton() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        size="sm"
        variant="secondary"
        onClick={() => setOpen(true)}
        data-testid="toolbar-parcel"
      >
        {t("parcel.toolbar", "Parcel")}
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={t("parcel.title", "Parcel editor")}
        testId="parcel-dialog"
        wide
      >
        <ParcelEditorPanel />
      </Dialog>
    </>
  );
}
