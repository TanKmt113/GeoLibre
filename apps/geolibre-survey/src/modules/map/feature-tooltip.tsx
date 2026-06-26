interface FeatureTooltipProps {
  label: string;
}

export function FeatureTooltip({ label }: FeatureTooltipProps) {
  return (
    <div
      className="pointer-events-none absolute left-2 top-2 z-20 rounded bg-black/70 px-2 py-1 text-xs text-white"
      data-testid="feature-tooltip"
    >
      {label}
    </div>
  );
}
