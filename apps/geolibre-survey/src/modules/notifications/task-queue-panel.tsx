import { useSurveyServices } from "@/core/providers";
import { useImportStore } from "@survey/core";
import { Button, Panel } from "@survey/ui";
import { useTranslation } from "react-i18next";
import { useSyncExternalStore } from "react";

const PROCESSING_TYPES = new Set([
  "duckdb",
  "transform",
  "geometry",
  "export",
  "validate",
]);

function formatElapsed(ms: number): string {
  const sec = Math.floor(ms / 1000);
  if (sec < 60) return `${sec}s`;
  return `${Math.floor(sec / 60)}m ${sec % 60}s`;
}

export function TaskQueuePanel() {
  const { t } = useTranslation();
  const { workers, importManager } = useSurveyServices();
  const activePreview = useImportStore((s) => s.activePreview);
  const jobs = useSyncExternalStore(
    (cb) => workers.subscribe(cb),
    () => workers.listJobs(),
    () => [],
  );

  const visibleJobs = jobs.filter((j) => {
    if (j.type === "import") {
      return j.status === "running" || j.status === "queued" || j.status === "failed";
    }
    if (PROCESSING_TYPES.has(j.type)) {
      return (
        j.status === "running" ||
        j.status === "queued" ||
        j.status === "failed" ||
        j.status === "cancelled"
      );
    }
    return false;
  });

  if (visibleJobs.length === 0 && !activePreview) return null;

  return (
    <Panel title={t("task.queue")} className="max-h-48 border-t">
      <ul className="max-h-40 overflow-auto p-2 text-xs">
        {visibleJobs.map((job) => {
          const elapsed =
            job.completedAt && job.createdAt
              ? formatElapsed(job.completedAt - job.createdAt)
              : formatElapsed(Date.now() - job.createdAt);
          const label =
            job.fileName ??
            job.formatId ??
            job.layerId ??
            job.type;

          return (
            <li
              key={job.id}
              className="flex items-center justify-between gap-2 border-b border-[var(--survey-border)] py-1 last:border-0"
              data-testid="task-queue-row"
            >
              <span className="min-w-0 truncate">
                <span className="font-medium">{job.type}</span> — {label} —{" "}
                {job.status} {job.progress}% ({elapsed})
              </span>
              <span className="flex shrink-0 gap-1">
                {job.status === "running" && job.type === "import" && job.formatId ? (
                  <Button
                    size="sm"
                    onClick={() => importManager.cancelJob(job.id, job.formatId!)}
                  >
                    {t("import.cancel", "Cancel")}
                  </Button>
                ) : null}
                {job.status === "running" && PROCESSING_TYPES.has(job.type) ? (
                  <Button size="sm" onClick={() => workers.cancel(job.id)}>
                    {t("task.cancel", "Cancel")}
                  </Button>
                ) : null}
                {job.status === "failed" && job.type === "import" && activePreview?.jobId === job.id ? (
                  <Button
                    size="sm"
                    onClick={() => void importManager.retryJob(activePreview)}
                  >
                    {t("import.retry", "Retry")}
                  </Button>
                ) : null}
                {job.status === "failed" && PROCESSING_TYPES.has(job.type) ? (
                  <>
                    <Button size="sm" onClick={() => void workers.retry(job.id)}>
                      {t("task.retry", "Retry")}
                    </Button>
                    <Button size="sm" onClick={() => void workers.resume(job.id)}>
                      {t("task.resume", "Resume")}
                    </Button>
                  </>
                ) : null}
              </span>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
