import { useCallback, useEffect, useRef } from "react";
import { useSurveyServices } from "@/core/providers";
import { useImportStore } from "@survey/core";
import type { ImportPreview, ImportUserOptions } from "@survey/core";

const PREVIEW_DEBOUNCE_MS = 450;

export function useImport() {
  const { importManager } = useSurveyServices();
  const setDropTargetActive = useImportStore((s) => s.setDropTargetActive);
  const setActivePreview = useImportStore((s) => s.setActivePreview);
  const setImporting = useImportStore((s) => s.setImporting);
  const activePreview = useImportStore((s) => s.activePreview);
  const isPreviewRefreshing = useImportStore((s) => s.isPreviewRefreshing);
  const previewDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (previewDebounceRef.current) clearTimeout(previewDebounceRef.current);
    };
  }, []);

  const onFiles = useCallback(
    async (files: FileList | File[]) => {
      const list = [...files];
      if (!list.length) return;
      setImporting(true, list[0]?.name ?? null);
      try {
        await importManager.enqueueFiles(list);
      } finally {
        setImporting(false, null);
      }
    },
    [importManager, setImporting],
  );

  const confirm = useCallback(async () => {
    if (!activePreview) return;
    if (previewDebounceRef.current) {
      clearTimeout(previewDebounceRef.current);
      previewDebounceRef.current = null;
    }
    setImporting(true, activePreview.fileName);
    try {
      await importManager.confirmImport(activePreview);
    } finally {
      setImporting(false, null);
    }
  }, [importManager, activePreview, setImporting]);

  const cancel = useCallback(() => {
    if (!activePreview) return;
    if (previewDebounceRef.current) {
      clearTimeout(previewDebounceRef.current);
      previewDebounceRef.current = null;
    }
    importManager.cancelJob(activePreview.jobId, activePreview.formatId);
    setActivePreview(null);
  }, [importManager, activePreview, setActivePreview]);

  const updateOptions = useCallback(
    (options: ImportUserOptions) => {
      if (!activePreview) return;
      const next = { ...activePreview, userOptions: options };
      setActivePreview(next);
      if (previewDebounceRef.current) clearTimeout(previewDebounceRef.current);
      previewDebounceRef.current = setTimeout(() => {
        previewDebounceRef.current = null;
        void importManager.refreshPreview(next);
      }, PREVIEW_DEBOUNCE_MS);
    },
    [activePreview, importManager, setActivePreview],
  );

  return {
    onFiles,
    confirm,
    cancel,
    updateOptions,
    setDropTargetActive,
    activePreview,
    isPreviewRefreshing,
  };
}
