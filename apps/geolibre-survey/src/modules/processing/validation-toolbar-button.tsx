import { ValidationReportPanel } from "@/modules/processing/validation-report-panel";
import { Button } from "@survey/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function ValidationToolbarButton() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        size="sm"
        variant="secondary"
        onClick={() => setOpen(true)}
        data-testid="toolbar-validation"
      >
        {t("validation.toolbar", "Validate")}
      </Button>
      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="presentation"
          onClick={() => setOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-auto rounded-lg bg-[var(--survey-panel)] p-4 shadow-lg"
            role="dialog"
            data-testid="validation-dialog"
            onClick={(e) => e.stopPropagation()}
          >
            <ValidationReportPanel />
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
