import { create } from "zustand";
import type {
  ExportJob,
  TransformationJob,
  ValidationReport,
} from "../types/processing.js";

export interface ProcessingStoreState {
  transformations: Map<string, TransformationJob>;
  exports: Map<string, ExportJob>;
  validations: Map<string, ValidationReport>;
  upsertTransformation: (job: TransformationJob) => void;
  upsertExport: (job: ExportJob) => void;
  upsertValidation: (report: ValidationReport) => void;
  removeJob: (id: string) => void;
}

export const useProcessingStore = create<ProcessingStoreState>()((set) => ({
  transformations: new Map(),
  exports: new Map(),
  validations: new Map(),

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

  removeJob: (id) =>
    set((s) => {
      const transformations = new Map(s.transformations);
      const exports = new Map(s.exports);
      const validations = new Map(s.validations);
      transformations.delete(id);
      exports.delete(id);
      validations.delete(id);
      return { transformations, exports, validations };
    }),
}));
