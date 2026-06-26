import { useSurveyServices } from "@/core/providers";
import { Panel } from "@survey/ui";
import { useTranslation } from "react-i18next";
import { useSyncExternalStore } from "react";

export function TaskQueuePanel() {
  const { t } = useTranslation();
  const { workers } = useSurveyServices();
  const jobs = useSyncExternalStore(
    (cb) => {
      const id = setInterval(cb, 500);
      return () => clearInterval(id);
    },
    () => workers.listJobs(),
    () => [],
  );

  if (jobs.length === 0) return null;

  return (
    <Panel title={t("task.queue")} className="max-h-40 border-t">
      <ul className="p-2 text-xs">
        {jobs.map((job) => (
          <li key={job.id} className="flex justify-between py-1">
            <span>{job.type}</span>
            <span>
              {job.status} {job.progress}%
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
