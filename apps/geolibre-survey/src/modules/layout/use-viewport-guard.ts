import { useEffect } from "react";
import { useProjectStore } from "@survey/core";

/** Degrade layout on narrow viewports — auto-collapse side panels. */
export function useViewportGuard(): void {
  const setDockLayout = useProjectStore((s) => s.setDockLayout);

  useEffect(() => {
    const check = () => {
      if (window.innerWidth < 1280) {
        const layout = useProjectStore.getState().dockLayout;
        setDockLayout({
          ...layout,
          leftSidebar: { ...layout.leftSidebar, collapsed: true },
          rightPanel: { ...layout.rightPanel, collapsed: true },
        });
      }
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, [setDockLayout]);
}
