import { useSurveyServices } from "@/core/providers";
import {
  usePhotogrammetrySessionStore,
} from "@survey/photogrammetry";
import { useTranslation } from "react-i18next";

export function CameraStationInspector({ layerId }: { layerId: string }) {
  const { t } = useTranslation();
  const { photogrammetry } = useSurveyServices();
  const selectedStationId = usePhotogrammetrySessionStore((s) => s.selectedStationId);
  const selectStation = usePhotogrammetrySessionStore((s) => s.selectStation);

  const mission = photogrammetry.getMission(layerId);
  if (!mission) {
    return (
      <p className="text-sm text-[var(--survey-text-muted)]">
        {t("photogrammetry.inspector.noMission")}
      </p>
    );
  }

  const selected =
    mission.stations.find((s) => s.id === selectedStationId) ?? mission.stations[0];

  return (
    <div className="space-y-2" data-testid="camera-station-inspector">
      <p className="text-xs font-medium text-[var(--survey-text-muted)]">
        {t("photogrammetry.inspector.title")}
      </p>
      <ul className="max-h-32 space-y-1 overflow-y-auto text-sm">
        {mission.stations.map((station) => (
          <li key={station.id}>
            <button
              type="button"
              className={`w-full rounded px-2 py-1 text-left hover:bg-[var(--survey-surface-hover)] ${
                selected?.id === station.id ? "bg-[var(--survey-surface-hover)]" : ""
              }`}
              onClick={() => selectStation(layerId, station.id)}
              data-testid={`camera-station-${station.id}`}
            >
              {station.photoId ?? station.id}
            </button>
          </li>
        ))}
      </ul>
      {selected ? (
        <dl className="grid grid-cols-2 gap-1 rounded border border-[var(--survey-border)] p-2 font-mono text-xs">
          <dt className="text-[var(--survey-text-muted)]">{t("photogrammetry.inspector.position")}</dt>
          <dd>
            {selected.position[0]!.toFixed(6)}, {selected.position[1]!.toFixed(6)},{" "}
            {selected.position[2]!.toFixed(1)} m
          </dd>
          <dt className="text-[var(--survey-text-muted)]">{t("photogrammetry.inspector.orientation")}</dt>
          <dd>
            ω {selected.orientation[0]!.toFixed(2)}° · φ {selected.orientation[1]!.toFixed(2)}° · κ{" "}
            {selected.orientation[2]!.toFixed(2)}°
          </dd>
        </dl>
      ) : (
        <p className="text-xs text-[var(--survey-text-muted)]">
          {t("photogrammetry.inspector.noStations")}
        </p>
      )}
    </div>
  );
}
