import { useAppStore } from "@survey/core";
import { StatusBar } from "@survey/ui";
import { useTranslation } from "react-i18next";

export function SurveyStatusBar() {
  const { t } = useTranslation();
  const pointerCoords = useAppStore((s) => s.pointerCoords);

  return (
    <StatusBar
      left={
        <span className="font-mono">
          {pointerCoords
            ? `${t("status.coords")}: ${pointerCoords[0].toFixed(5)}, ${pointerCoords[1].toFixed(5)}`
            : "—"}
        </span>
      }
      right={t("status.scale")}
    />
  );
}
