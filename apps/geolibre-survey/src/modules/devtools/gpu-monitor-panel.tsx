import { useSurveyServices } from "@/core/providers";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

function formatMb(bytes: number): string {
  return (bytes / (1024 * 1024)).toFixed(1);
}

export function GpuMonitorPanel() {
  const { t } = useTranslation();
  const { gpu } = useSurveyServices();
  const [stats, setStats] = useState(gpu.resources.getStats());
  const [fps, setFps] = useState(0);
  const [scale, setScale] = useState(gpu.resolution.getScale());

  useEffect(() => {
    gpu.fps.start();
    const unsub = gpu.fps.onLowFps((measured) => {
      setScale(gpu.resolution.update(measured));
    });
    const id = window.setInterval(() => {
      setStats(gpu.resources.getStats());
      setFps(gpu.fps.getFps());
      setScale(gpu.resolution.getScale());
    }, 500);
    return () => {
      unsub();
      window.clearInterval(id);
    };
  }, [gpu]);

  const pressurePct = Math.round(stats.pressureRatio * 100);

  return (
    <div className="space-y-1 text-xs font-mono" data-testid="gpu-monitor-panel">
      <div>
        FPS: {fps} · {t("devtools.resolutionScale", "scale")}: {(scale * 100).toFixed(0)}%
      </div>
      <div>
        GPU: {formatMb(stats.totalBytes)} / {formatMb(stats.budgetBytes)} MB ({pressurePct}%)
      </div>
      <div>
        {t("devtools.buffers", "Buffers")}: {formatMb(stats.bufferBytes)} MB ·{" "}
        {t("devtools.textures", "Textures")}: {formatMb(stats.textureBytes)} MB
      </div>
      <div>
        {t("devtools.handles", "Handles")}: {stats.handleCount}
      </div>
      <ul className="max-h-24 overflow-auto text-[10px] text-[var(--survey-muted)]">
        {gpu.resources.listHandles().slice(0, 8).map((h) => (
          <li key={h.id}>
            {h.kind} · {h.owner} · {formatMb(h.sizeBytes)} MB
          </li>
        ))}
      </ul>
    </div>
  );
}
