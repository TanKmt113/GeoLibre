import { useSurveyServices } from "@/core/providers";
import { useAppStore, useProjectStore } from "@survey/core";
import { StatusBar } from "@survey/ui";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  formatVn2000Pair,
  projectDefaultCrs,
} from "@/modules/survey/measure-format";

export function SurveyStatusBar() {
  const { t } = useTranslation();
  const { coords } = useSurveyServices();
  const pointerCoords = useAppStore((s) => s.pointerCoords);
  const layers = useProjectStore((s) => s.layers);
  const crs = useMemo(() => projectDefaultCrs(layers), [layers]);

  const coordLabel = pointerCoords
    ? formatVn2000Pair(
        pointerCoords[0],
        pointerCoords[1],
        coords.transformer.transform,
        crs,
      )
    : "—";

  return (
    <StatusBar
      left={
        <span className="font-mono">
          {t("status.coords")}: {coordLabel}
        </span>
      }
      right={t("status.scale")}
    />
  );
}
