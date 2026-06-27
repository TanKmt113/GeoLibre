import type { ProfileSample } from "@survey/terrain";

interface TerrainProfileChartProps {
  samples: ProfileSample[];
  width?: number;
  height?: number;
}

export function TerrainProfileChart({
  samples,
  width = 320,
  height = 120,
}: TerrainProfileChartProps) {
  if (samples.length < 2) {
    return (
      <p className="p-2 text-sm text-[var(--survey-text-muted)]" data-testid="terrain-profile-empty">
        No profile samples
      </p>
    );
  }

  const maxDist = samples[samples.length - 1]!.distanceM || 1;
  let minZ = Number.POSITIVE_INFINITY;
  let maxZ = Number.NEGATIVE_INFINITY;
  for (const s of samples) {
    if (s.elevationM < minZ) minZ = s.elevationM;
    if (s.elevationM > maxZ) maxZ = s.elevationM;
  }
  const zSpan = maxZ - minZ || 1;
  const pad = 8;

  const points = samples
    .map((s) => {
      const x = pad + ((width - pad * 2) * s.distanceM) / maxDist;
      const y = height - pad - ((height - pad * 2) * (s.elevationM - minZ)) / zSpan;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <svg
      width={width}
      height={height}
      className="rounded border border-[var(--survey-border)] bg-[var(--survey-panel)]"
      data-testid="terrain-profile-chart"
      role="img"
      aria-label="Elevation profile"
    >
      <polyline
        fill="none"
        stroke="var(--survey-accent-line)"
        strokeWidth={2}
        points={points}
      />
    </svg>
  );
}
