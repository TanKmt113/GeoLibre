import { useEffect } from "react";
import { useSurveyServices } from "@/core/providers";
import { MAP_FEATURE_SYNC_CAP, useNotificationStore } from "@survey/core";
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
      bus.subscribe("import.completed", (e) => {
        addToast(t("import.completed", "Import completed"), "success");
        if (e.mapDisplayCapped && e.totalFeatures) {
          addToast(
            t("import.mapCapped", {
              defaultValue:
                "Showing {{shown}} of {{total}} points on the map. Full data is in the attribute table.",
              shown: MAP_FEATURE_SYNC_CAP.toLocaleString(),
              total: e.totalFeatures.toLocaleString(),
            }),
            "info",
          );
        }
      }),
      bus.subscribe("import.failed", (e) => {
        addToast(e.message, "error");
      }),
    ];
    return () => unsubs.forEach((u) => u());
  }, [bus, addToast, t]);
}
