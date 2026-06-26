import type { SurveyPlugin } from "@survey/plugins";
import type { ComponentType } from "react";

const HelloSidebar: ComponentType = () => {
  return (
    <div className="p-2 text-sm text-[var(--survey-text-muted)]">
      Hello from reference plugin sidebar
    </div>
  );
};

export const helloSurveyPlugin: SurveyPlugin = {
  id: "hello-survey",
  name: "Hello Survey",
  version: "0.1.0",
  activate(ctx) {
    ctx.registerToolbarButton({
      id: "hello-btn",
      group: "plugin",
      label: "Hello",
      onClick: () => {
        ctx.bus.publish("file.imported", {
          fileName: "hello.txt",
          mimeType: "text/plain",
        });
      },
    });
    ctx.registerSidebar({
      id: "hello-sidebar",
      title: "Hello",
      component: HelloSidebar,
      defaultZone: "right",
    });
    ctx.registerModule({ id: "hello-module", init: () => {} });
    ctx.registerTool({
      id: "hello-tool",
      label: "Hello Tool",
      onActivate: () => {},
    });
    ctx.registerContextMenuItem({
      id: "hello-ctx",
      context: "map",
      label: "Hello Map",
      onSelect: () => {},
    });
  },
  deactivate() {},
};
