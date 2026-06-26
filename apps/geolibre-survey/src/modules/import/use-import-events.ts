import { useEffect } from "react";
import { useSurveyServices } from "@/core/providers";
import { useNotificationStore } from "@survey/core";
import { useTranslation } from "react-i18next";

/** Single layout-level subscription for import toasts (avoids duplicate listeners). */
export function useImportEvents(): void {
  const { t } = useTranslation();
  const { bus } = useSurveyServices();
  const addToast = useNotificationStore((s) => s.addToast);

  useEffect(() => {
    const unsubs = [
      bus.subscribe("import.started", (e) => {
        addToast(`${t("import.loading", "Reading file")}: ${e.fileName}`, "info");
      }),
      bus.subscribe("import.previewReady", () => {
        addToast(t("import.previewReady", "Preview ready — confirm import"), "info");
      }),
      bus.subscribe("import.completed", () => {
        addToast(t("import.completed", "Import completed"), "success");
      }),
      bus.subscribe("import.failed", (e) => {
        addToast(e.message, "error");
      }),
    ];
    return () => unsubs.forEach((u) => u());
  }, [bus, addToast, t]);
}
