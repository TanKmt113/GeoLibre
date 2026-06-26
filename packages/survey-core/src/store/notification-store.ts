import { create } from "zustand";

export type NotificationKind = "toast" | "progress";
export type ToastVariant = "info" | "success" | "warning" | "error";

export interface NotificationItem {
  id: string;
  kind: NotificationKind;
  variant: ToastVariant;
  message: string;
  progress?: number;
  dismissible: boolean;
  durationMs?: number;
}

export interface NotificationState {
  items: NotificationItem[];
  addToast: (
    message: string,
    variant?: ToastVariant,
    durationMs?: number,
  ) => string;
  addProgress: (message: string, progress?: number) => string;
  updateProgress: (id: string, progress: number, message?: string) => void;
  dismiss: (id: string) => void;
}

export const useNotificationStore = create<NotificationState>()((set) => ({
  items: [],
  addToast: (message, variant = "info", durationMs = 4000) => {
    const id = crypto.randomUUID();
    set((s) => ({
      items: [
        ...s.items,
        { id, kind: "toast", variant, message, dismissible: true, durationMs },
      ],
    }));
    if (durationMs > 0) {
      setTimeout(() => {
        set((s) => ({ items: s.items.filter((i) => i.id !== id) }));
      }, durationMs);
    }
    return id;
  },
  addProgress: (message, progress = 0) => {
    const id = crypto.randomUUID();
    set((s) => ({
      items: [
        ...s.items,
        {
          id,
          kind: "progress",
          variant: "info",
          message,
          progress,
          dismissible: false,
        },
      ],
    }));
    return id;
  },
  updateProgress: (id, progress, message) =>
    set((s) => ({
      items: s.items.map((i) =>
        i.id === id ? { ...i, progress, ...(message ? { message } : {}) } : i,
      ),
    })),
  dismiss: (id) =>
    set((s) => ({ items: s.items.filter((i) => i.id !== id) })),
}));
