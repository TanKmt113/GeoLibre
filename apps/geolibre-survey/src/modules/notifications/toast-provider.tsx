import { useNotificationStore } from "@survey/core";
import { Toast } from "@survey/ui";
import { createPortal } from "react-dom";

export function ToastProvider() {
  const items = useNotificationStore((s) => s.items);
  const dismiss = useNotificationStore((s) => s.dismiss);

  return createPortal(
    <div className="pointer-events-none fixed bottom-4 right-4 z-[70] flex flex-col gap-2">
      {items
        .filter((i) => i.kind === "toast")
        .map((item) => (
          <div key={item.id} className="pointer-events-auto">
            <Toast
              message={item.message}
              variant={item.variant}
              onDismiss={() => dismiss(item.id)}
            />
          </div>
        ))}
    </div>,
    document.body,
  );
}
