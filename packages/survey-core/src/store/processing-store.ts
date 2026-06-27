import { create } from "zustand";
import type {
  ExportJob,
  ReportJob,
  TransformationJob,
  ValidationReport,
} from "../types/processing.js";

export interface ProcessingStoreState {
  transformations: Map<string, TransformationJob>;
  exports: Map<string, ExportJob>;
  validations: Map<string, ValidationReport>;
  reports: Map<string, ReportJob>;
  upsertTransformation: (job: TransformationJob) => void;
  upsertExport: (job: ExportJob) => void;
  upsertValidation: (report: ValidationReport) => void;
  upsertReport: (job: ReportJob) => void;
  removeJob: (id: string) => void;
}

export const useProcessingStore = create<ProcessingStoreState>()((set) => ({
  transformations: new Map(),
  exports: new Map(),
  validations: new Map(),
  reports: new Map(),

  upsertTransformation: (job) =>
    set((s) => {
      const transformations = new Map(s.transformations);
      transformations.set(job.id, job);
      return { transformations };
    }),

  upsertExport: (job) =>
    set((s) => {
      const exports = new Map(s.exports);
      exports.set(job.id, job);
      return { exports };
    }),

  upsertValidation: (report) =>
    set((s) => {
      const validations = new Map(s.validations);
      validations.set(report.id, report);
      return { validations };
    }),

  upsertReport: (job) =>
    set((s) => {
      const reports = new Map(s.reports);
      reports.set(job.id, job);
      return { reports };
    }),

  removeJob: (id) =>
    set((s) => {
      const transformations = new Map(s.transformations);
      const exports = new Map(s.exports);
      const validations = new Map(s.validations);
      const reports = new Map(s.reports);
      transformations.delete(id);
      exports.delete(id);
      validations.delete(id);
      reports.delete(id);
      return { transformations, exports, validations, reports };
    }),
}));
