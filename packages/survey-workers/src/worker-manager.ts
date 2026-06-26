import type { EventBus, SurveyEventMap, WorkerJob, WorkerType } from "@survey/core";

type WorkerRequest =
  | { kind: "run"; jobId: string; type: WorkerType; payload: unknown }
  | { kind: "cancel"; jobId: string };

type WorkerResponse =
  | { kind: "progress"; jobId: string; percent: number; stage?: string }
  | { kind: "complete"; jobId: string; result: unknown }
  | { kind: "error"; jobId: string; message: string };

/**
 * Routes heavy work off the main UI thread.
 * Phase 1: stub workers with mock progress.
 */
export class WorkerManager {
  private workers = new Map<WorkerType, Worker>();
  private jobs = new Map<string, WorkerJob>();
  private urls = new Map<WorkerType, string>();

  constructor(private bus?: EventBus<SurveyEventMap>) {}

  register(type: WorkerType, url: string): void {
    this.urls.set(type, url);
  }

  getJob(id: string): WorkerJob | undefined {
    return this.jobs.get(id);
  }

  listJobs(): WorkerJob[] {
    return [...this.jobs.values()].sort((a, b) => b.createdAt - a.createdAt);
  }

  async run(type: WorkerType, payload: unknown = {}): Promise<unknown> {
    const jobId = crypto.randomUUID();
    const job: WorkerJob = {
      id: jobId,
      type,
      status: "queued",
      progress: 0,
      createdAt: Date.now(),
    };
    this.jobs.set(jobId, job);
    this.bus?.publish("worker.started", { jobId, workerType: type });

    const worker = this.getOrCreateWorker(type);
    job.status = "running";
    this.jobs.set(jobId, { ...job });

    return new Promise((resolve, reject) => {
      const onMessage = (event: MessageEvent<WorkerResponse>) => {
        const msg = event.data;
        if (msg.jobId !== jobId) return;
        if (msg.kind === "progress") {
          const updated = {
            ...job,
            status: "running" as const,
            progress: msg.percent,
            stage: msg.stage,
          };
          this.jobs.set(jobId, updated);
          this.bus?.publish("worker.progress", {
            jobId,
            percent: msg.percent,
            stage: msg.stage,
          });
        } else if (msg.kind === "complete") {
          worker.removeEventListener("message", onMessage);
          const done = {
            ...job,
            status: "completed" as const,
            progress: 100,
            completedAt: Date.now(),
            result: msg.result,
          };
          this.jobs.set(jobId, done);
          this.bus?.publish("worker.finished", { jobId, result: msg.result });
          resolve(msg.result);
        } else if (msg.kind === "error") {
          worker.removeEventListener("message", onMessage);
          const failed = {
            ...job,
            status: "failed" as const,
            completedAt: Date.now(),
            error: msg.message,
          };
          this.jobs.set(jobId, failed);
          this.bus?.publish("worker.finished", {
            jobId,
            error: msg.message,
          });
          reject(new Error(msg.message));
        }
      };
      worker.addEventListener("message", onMessage);
      worker.postMessage({
        kind: "run",
        jobId,
        type,
        payload,
      } satisfies WorkerRequest);
    });
  }

  cancel(jobId: string): void {
    const job = this.jobs.get(jobId);
    if (!job) return;
    const worker = this.workers.get(job.type);
    worker?.postMessage({ kind: "cancel", jobId } satisfies WorkerRequest);
    this.jobs.set(jobId, { ...job, status: "cancelled", completedAt: Date.now() });
  }

  private getOrCreateWorker(type: WorkerType): Worker {
    let worker = this.workers.get(type);
    if (!worker) {
      const url = this.urls.get(type);
      if (!url) throw new Error(`No worker registered for type: ${type}`);
      worker = new Worker(url, { type: "module" });
      this.workers.set(type, worker);
    }
    return worker;
  }
}
