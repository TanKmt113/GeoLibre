import { useSurveyServices } from "@/core/providers";
import { TerrainProfileChart } from "@/modules/terrain/terrain-profile-chart";
import { useProjectStore } from "@survey/core";
import type { ProfileSample } from "@survey/terrain";
import { Button } from "@survey/ui";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";

export function ProfilePanel() {
  const { t } = useTranslation();
  const { terrain } = useSurveyServices();
  const layers = useProjectStore((s) => s.layers);
  const terrainLayers = layers.filter((l) => l.type === "terrain");
  const [layerId, setLayerId] = useState(terrainLayers[0]?.id ?? "");
  const [samples, setSamples] = useState<ProfileSample[]>([]);
  const [busy, setBusy] = useState(false);

  const selected = terrainLayers.find((l) => l.id === layerId) ?? terrainLayers[0];
  const terrainSourceId = (
    selected?.metadata as { terrainSourceId?: string } | undefined
  )?.terrainSourceId;

  const runProfile = useCallback(async () => {
    if (!terrainSourceId) return;
    setBusy(true);
    try {
      const samples = await terrain.profile(
        terrainSourceId,
        {
          type: "LineString",
          coordinates: [
            [105.78, 21.02],
            [105.79, 21.03],
          ],
        },
        25,
      );
      setSamples(samples);
    } finally {
      setBusy(false);
    }
  }, [terrain, terrainSourceId]);

  if (terrainLayers.length === 0) {
    return (
      <p className="text-sm text-[var(--survey-muted)]" data-testid="profile-panel-empty">
        {t("analysis.profile.noLayers", "Import a DEM first (Data → Terrain).")}
      </p>
    );
  }

  return (
    <div className="space-y-3 text-sm" data-testid="profile-panel">
      <label className="flex flex-col gap-1">
        <span>{t("analysis.profile.layer", "DEM layer")}</span>
        <select
          className="survey-input"
          value={selected?.id ?? ""}
          onChange={(e) => setLayerId(e.target.value)}
        >
          {terrainLayers.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
      </label>
      <Button size="sm" disabled={busy || !terrainSourceId} onClick={() => void runProfile()}>
        {busy ? t("analysis.profile.running", "Sampling…") : t("analysis.profile.run", "Sample profile")}
      </Button>
      <TerrainProfileChart samples={samples} width={480} height={160} />
    </div>
  );
}
