import type { LayoutElement, MapFrameSpec } from "@survey/print";
import { computeScaleBarMeters, formatGridLabel } from "@survey/print";
import { useProjectStore } from "@survey/core";

interface NorthArrowProps {
  sizeMm?: number;
  className?: string;
}

export function NorthArrowPreview({ sizeMm = 18, className }: NorthArrowProps) {
  const px = sizeMm * 2;
  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 36 36"
      className={className}
      aria-hidden
    >
      <polygon points="18,4 6,30 30,30" fill="none" stroke="currentColor" strokeWidth="2" />
      <text x="14" y="22" fontSize="10" fontWeight="bold">
        N
      </text>
    </svg>
  );
}

interface ScaleBarProps {
  mapFrame: MapFrameSpec;
  maxWidthMm?: number;
}

export function ScaleBarPreview({ mapFrame, maxWidthMm = 80 }: ScaleBarProps) {
  const meters = computeScaleBarMeters(mapFrame, maxWidthMm);
  return (
    <div className="inline-flex flex-col gap-0.5 text-xs text-[var(--survey-text)]">
      <div
        className="h-1.5 rounded-sm bg-[var(--survey-text)]"
        style={{ width: `${maxWidthMm * 1.2}px` }}
      />
      <span>{meters} m</span>
    </div>
  );
}

interface LegendProps {
  layerIds: string[];
}

export function LegendPreview({ layerIds }: LegendProps) {
  const layers = useProjectStore((s) => s.layers);
  const names = layerIds.map((id) => layers.find((l) => l.id === id)?.name ?? id.slice(0, 8));
  return (
    <ul className="space-y-0.5 text-xs">
      {names.map((name) => (
        <li key={name} className="flex items-center gap-1">
          <span className="inline-block h-2 w-2 rounded-sm bg-[var(--survey-accent)]" />
          {name}
        </li>
      ))}
    </ul>
  );
}

interface GridOverlayProps {
  mapFrame: MapFrameSpec;
  intervalM: number;
  labelFormat: string;
}

export function GridOverlayPreview({ mapFrame, intervalM, labelFormat }: GridOverlayProps) {
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  return (
    <div className="pointer-events-none absolute inset-0">
      {ticks.map((t) => {
        const lng = mapFrame.center[0] + (t - 0.5) * 0.02;
        const lat = mapFrame.center[1] + (t - 0.5) * 0.02;
        const label = formatGridLabel(lng, lat, labelFormat, intervalM);
        return (
          <span
            key={t}
            className="absolute text-[9px] text-[var(--survey-text-muted)]"
            style={{ left: `${t * 100}%`, bottom: 2, transform: "translateX(-50%)" }}
          >
            {label}
          </span>
        );
      })}
    </div>
  );
}

export function LayoutElementPreview({
  element,
  mapFrame,
}: {
  element: LayoutElement;
  mapFrame: MapFrameSpec;
}) {
  if (element.type === "north-arrow") {
    return <NorthArrowPreview sizeMm={element.sizeMm} />;
  }
  if (element.type === "scale-bar") {
    return <ScaleBarPreview mapFrame={mapFrame} maxWidthMm={element.maxWidthMm} />;
  }
  if (element.type === "legend") {
    return <LegendPreview layerIds={element.layerIds} />;
  }
  if (element.type === "grid") {
    return (
      <GridOverlayPreview
        mapFrame={mapFrame}
        intervalM={element.intervalM}
        labelFormat={element.labelFormat}
      />
    );
  }
  if (element.type === "title-block") {
    return (
      <div className="text-xs">
        {element.fields.map((f) => (
          <div key={f.key}>
            <strong>{f.key}:</strong> {f.value}
          </div>
        ))}
      </div>
    );
  }
  if (element.type === "text") {
    return <span className="text-xs">{element.content}</span>;
  }
  return null;
}
