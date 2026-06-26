import { useEffect } from "react";
import { useProjectStore } from "@survey/core";

/** Degrade layout on narrow viewports — auto-collapse side panels once. */
export function useViewportGuard(): void {
  const setDockLayout = useProjectStore((s) => s.setDockLayout);

  useEffect(() => {
    let applied = false;
    const check = () => {
      if (applied || window.innerWidth >= 1280) return;
      applied = true;
      const layout = useProjectStore.getState().dockLayout;
      setDockLayout({
        ...layout,
        leftSidebar: { ...layout.leftSidebar, collapsed: true },
        rightPanel: { ...layout.rightPanel, collapsed: true },
      });
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, [setDockLayout]);
}
