import { GeometryToolsPanel } from "@/modules/processing/geometry-tools-panel";
import { Button } from "@survey/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function GeometryToolbarButton() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        size="sm"
        variant="secondary"
        onClick={() => setOpen(true)}
        data-testid="toolbar-geometry-tools"
      >
        {t("geometry.toolbar", "Geometry")}
      </Button>
      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="presentation"
          onClick={() => setOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-md overflow-auto rounded-lg bg-[var(--survey-panel)] p-4 shadow-lg"
            role="dialog"
            onClick={(e) => e.stopPropagation()}
          >
            <GeometryToolsPanel />
            <div className="mt-4 flex justify-end">
              <Button size="sm" variant="secondary" onClick={() => setOpen(false)}>
                {t("common.cancel", "Cancel")}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
