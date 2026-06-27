import { useSurveyServices } from "@/core/providers";
import { useSceneStore, type ViewMode } from "@survey/core";
import { Button, ButtonGroup, ButtonGroupItem } from "@survey/ui";
import { useTranslation } from "react-i18next";

const MODES: ViewMode[] = ["2d", "2.5d", "3d"];

export function SceneToolbar() {
  const { t } = useTranslation();
  const { scene } = useSurveyServices();
  const viewMode = useSceneStore((s) => s.viewMode);
  const lightingEnabled = useSceneStore((s) => s.lightingEnabled);
  const fogEnabled = useSceneStore((s) => s.fogEnabled);

  return (
    <div className="flex items-center gap-2" data-testid="scene-toolbar">
      <ButtonGroup>
        {MODES.map((mode) => (
          <ButtonGroupItem
            key={mode}
            active={viewMode === mode}
            onClick={() => void scene.setViewMode(mode)}
            data-testid={`scene-mode-${mode}`}
          >
            {t(`scene.mode.${mode}`)}
          </ButtonGroupItem>
        ))}
      </ButtonGroup>
      <Button
        size="sm"
        variant={lightingEnabled ? "primary" : "ghost"}
        onClick={() => scene.setLighting(!lightingEnabled)}
      >
        {t("scene.lighting")}
      </Button>
      <Button
        size="sm"
        variant={fogEnabled ? "primary" : "ghost"}
        onClick={() => scene.setFog(!fogEnabled)}
      >
        {t("scene.fog")}
      </Button>
    </div>
  );
}
