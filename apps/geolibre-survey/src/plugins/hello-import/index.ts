import helloImportWorkerUrl from "./hello-import.worker?worker&url";
import type { SurveyPlugin } from "@survey/plugins";

const HELLO_FORMAT = "hello-import";

export const helloImportPlugin: SurveyPlugin = {
  id: "hello-import",
  name: "Hello Import",
  version: "0.1.0",
  activate(ctx) {
    ctx.registerImporter({
      id: HELLO_FORMAT,
      label: "Hello Import",
      extensions: [".hello"],
      supported: true,
      workerUrl: helloImportWorkerUrl,
      priority: 1,
    });
    ctx.registerToolbarButton({
      id: "hello-import-btn",
      group: "import",
      label: "Hello Import",
      onClick: () => {
        ctx.bus.publish("file.imported", {
          fileName: "demo.hello",
          mimeType: "application/x-hello-import",
        });
      },
    });
  },
  deactivate() {},
};

export { HELLO_FORMAT };
