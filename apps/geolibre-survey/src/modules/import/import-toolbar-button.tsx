import { IconUpload } from "@/components/icons";
import { openImportFilePicker } from "@/modules/import/import-file-picker";
import { useNotificationStore } from "@survey/core";
import { Button } from "@survey/ui";
import { useTranslation } from "react-i18next";

export function ImportToolbarButton() {
  const { t } = useTranslation();
  const addToast = useNotificationStore((s) => s.addToast);

  return (
    <Button
      size="sm"
      variant="primary"
      onClick={() => {
        const opened = openImportFilePicker();
        if (!opened) {
          addToast(t("import.pickerUnavailable", "Map not ready — try again"), "warning");
        }
      }}
      data-testid="import-file-btn"
    >
      <span className="mr-1 inline-flex"><IconUpload /></span>
      {t("import.open", "Import")}
    </Button>
  );
}
