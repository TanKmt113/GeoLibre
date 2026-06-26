import { useAppStore } from "@survey/core";
import { StatusBar } from "@survey/ui";
import { useTranslation } from "react-i18next";

export function SurveyStatusBar() {
  const { t } = useTranslation();
  const pointerCoords = useAppStore((s) => s.pointerCoords);

  return (
    <StatusBar
      left={
        pointerCoords
          ? `${t("status.coords")}: ${pointerCoords[0].toFixed(5)}, ${pointerCoords[1].toFixed(5)}`
          : "—"
      }
      right={t("status.scale")}
    />
  );
}
