import { useMemo } from "react";
import { useTranslation } from "react-i18next";

export interface ProfileStation {
  chainage: number;
  elevation: number;
  easting?: number;
  northing?: number;
}

interface ProfileChartProps {
  stations: ProfileStation[];
}

/** Simple profile table + sparkline for survey cross-section. */
export function ProfileChart({ stations }: ProfileChartProps) {
  const { t } = useTranslation();
  const stats = useMemo(() => {
    if (!stations.length) return null;
    const elevations = stations.map((s) => s.elevation);
    const min = Math.min(...elevations);
    const max = Math.max(...elevations);
    const len = stations[stations.length - 1]?.chainage ?? 0;
    return { min, max, len };
  }, [stations]);

  if (!stations.length) {
    return (
      <p className="text-xs text-[var(--survey-muted)]">
        {t("measure.profileEmpty", "Add profile points on the map")}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-2" data-testid="profile-chart">
      {stats ? (
        <p className="text-xs text-[var(--survey-muted)]">
          {t("measure.profileSummary", "Length {{len}} m · Δelev {{de}} m", {
            len: stats.len.toFixed(1),
            de: (stats.max - stats.min).toFixed(2),
          })}
        </p>
      ) : null}
      <div className="h-16 rounded border border-[var(--survey-border-subtle)] bg-[var(--survey-panel)] p-1">
        <svg viewBox="0 0 100 40" className="h-full w-full" preserveAspectRatio="none">
          <polyline
            fill="none"
            stroke="#2563eb"
            strokeWidth="1.5"
            points={stations
              .map((s, i) => {
                const x = stats?.len ? (s.chainage / stats.len) * 100 : i * 10;
                const y =
                  stats && stats.max !== stats.min
                    ? 38 - ((s.elevation - stats.min) / (stats.max - stats.min)) * 34
                    : 20;
                return `${x},${y}`;
              })
              .join(" ")}
          />
        </svg>
      </div>
      <div className="max-h-32 overflow-auto rounded border text-xs">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-[var(--survey-panel)] text-left">
              <th className="px-2 py-1">{t("measure.chainage", "Chainage")}</th>
              <th className="px-2 py-1">{t("measure.elevation", "Elev.")}</th>
            </tr>
          </thead>
          <tbody>
            {stations.map((s, i) => (
              <tr key={i} className="border-t border-[var(--survey-border-subtle)]">
                <td className="px-2 py-1 font-mono">{s.chainage.toFixed(1)}</td>
                <td className="px-2 py-1 font-mono">{s.elevation.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function buildProfileStations(
  points: [number, number][],
  elevations?: number[],
): ProfileStation[] {
  if (points.length < 2) return [];
  const stations: ProfileStation[] = [{ chainage: 0, elevation: elevations?.[0] ?? 0 }];
  let chain = 0;
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1]!;
    const [x1, y1] = points[i]!;
    chain += Math.hypot(x1 - x0, y1 - y0) * 111_320;
    stations.push({
      chainage: chain,
      elevation: elevations?.[i] ?? i * 0.5,
      easting: x1,
      northing: y1,
    });
  }
  return stations;
}
