import { useSurveyServices } from "@/core/providers";
import { useImportStore } from "@survey/core";
import { Button, Panel } from "@survey/ui";
import { useTranslation } from "react-i18next";
import { useSyncExternalStore } from "react";

export function TaskQueuePanel() {
  const { t } = useTranslation();
  const { workers, importManager } = useSurveyServices();
  const activePreview = useImportStore((s) => s.activePreview);
  const jobs = useSyncExternalStore(
    (cb) => workers.subscribe(cb),
    () => workers.listJobs(),
    () => [],
  );

  const importJobs = jobs.filter(
    (j) =>
      j.type === "import" &&
      (j.status === "running" || j.status === "queued"),
  );
  if (importJobs.length === 0 && !activePreview) return null;

  return (
    <Panel title={t("task.queue")} className="max-h-40 border-t">
      <ul className="p-2 text-xs">
        {importJobs.map((job) => (
          <li key={job.id} className="flex items-center justify-between gap-2 py-1">
            <span className="truncate">
              {job.fileName || job.formatId || "import"} — {job.status}{" "}
              {job.progress}%
            </span>
            <span className="flex gap-1">
              {job.status === "running" && job.formatId && (
                <Button
                  size="sm"
                  onClick={() => importManager.cancelJob(job.id, job.formatId!)}
                >
                  {t("import.cancel", "Cancel")}
                </Button>
              )}
              {job.status === "failed" && activePreview?.jobId === job.id && (
                <Button
                  size="sm"
                  onClick={() => void importManager.retryJob(activePreview)}
                >
                  {t("import.retry", "Retry")}
                </Button>
              )}
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
