import { useSurveyServices } from "@/core/providers";
import { useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";

export function WorkerMonitor() {
  const { t } = useTranslation();
  const { workers } = useSurveyServices();
  const jobs = useSyncExternalStore(
    (cb) => workers.subscribe(cb),
    () => workers.listJobs(),
    () => [],
  );

  const recent = jobs.slice(0, 12);

  return (
    <div className="space-y-2 text-xs" data-testid="worker-monitor">
      <p className="text-[var(--survey-muted)]">
        {t("devtools.workerHint", "{{count}} jobs tracked", { count: jobs.length })}
      </p>
      <ul className="max-h-40 space-y-1 overflow-auto">
        {recent.length === 0 ? (
          <li className="text-[var(--survey-muted)]">{t("devtools.noJobs", "No worker jobs")}</li>
        ) : (
          recent.map((job) => (
            <li
              key={job.id}
              className="rounded border border-[var(--survey-border)] px-2 py-1"
              data-testid="worker-monitor-row"
            >
              <span className="font-medium">{job.type}</span> — {job.status} — {job.progress}%
              {job.stage ? ` (${job.stage})` : ""}
              {job.error ? (
                <span className="block text-red-600">{job.error}</span>
              ) : null}
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
