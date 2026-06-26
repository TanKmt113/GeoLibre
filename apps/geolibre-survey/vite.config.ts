import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    dedupe: ["react", "react-dom", "zustand"],
    alias: {
      "@": path.resolve(__dirname, "./src"),
      react: path.resolve(__dirname, "node_modules/react"),
      "react-dom": path.resolve(__dirname, "node_modules/react-dom"),
      "react/jsx-runtime": path.resolve(
        __dirname,
        "node_modules/react/jsx-runtime.js",
      ),
      "react/jsx-dev-runtime": path.resolve(
        __dirname,
        "node_modules/react/jsx-dev-runtime.js",
      ),
      "@survey/core": path.resolve(__dirname, "../../packages/survey-core/src/index.ts"),
      "@survey/ui": path.resolve(__dirname, "../../packages/survey-ui/src/index.ts"),
      "@survey/map": path.resolve(__dirname, "../../packages/survey-map/src/index.ts"),
      "@survey/workers": path.resolve(__dirname, "../../packages/survey-workers/src/index.ts"),
      "@survey/wasm": path.resolve(__dirname, "../../packages/survey-wasm/src/index.ts"),
      "@survey/plugins": path.resolve(__dirname, "../../packages/survey-plugins/src/index.ts"),
      "@survey/import/worker": path.resolve(__dirname, "../../packages/survey-import/src/worker-entry.ts"),
      "@survey/import": path.resolve(__dirname, "../../packages/survey-import/src/index.ts"),
      "@survey/duckdb": path.resolve(__dirname, "../../packages/survey-duckdb/src/index.ts"),
      "@survey/coords": path.resolve(__dirname, "../../packages/survey-coords/src/index.ts"),
      "@survey/geometry": path.resolve(__dirname, "../../packages/survey-geometry/src/index.ts"),
      "@survey/geometry/operations": path.resolve(__dirname, "../../packages/survey-geometry/src/operations/index.ts"),
      "@survey/spatial": path.resolve(__dirname, "../../packages/survey-spatial/src/index.ts"),
      "@survey/export/writers": path.resolve(__dirname, "../../packages/survey-export/src/writers/index.ts"),
      "@survey/export": path.resolve(__dirname, "../../packages/survey-export/src/index.ts"),
      "@survey/validate": path.resolve(__dirname, "../../packages/survey-validate/src/index.ts"),
      "@survey/validate/rules": path.resolve(__dirname, "../../packages/survey-validate/src/rules/index.ts"),
      "@survey/cad/dxf-pipeline": path.resolve(
        __dirname,
        "../../packages/survey-cad/src/dxf-pipeline.ts",
      ),
      "@survey/cad": path.resolve(__dirname, "../../packages/survey-cad/src/index.ts"),
      "@survey/cogo": path.resolve(__dirname, "../../packages/survey-cogo/src/index.ts"),
      "@survey/topology": path.resolve(__dirname, "../../packages/survey-topology/src/index.ts"),
      "@survey/snap": path.resolve(__dirname, "../../packages/survey-snap/src/index.ts"),
      "@survey/parcel": path.resolve(__dirname, "../../packages/survey-parcel/src/index.ts"),
      "@survey/print": path.resolve(__dirname, "../../packages/survey-print/src/index.ts"),
      "@survey/reports": path.resolve(__dirname, "../../packages/survey-reports/src/index.ts"),
    },
  },
  server: {
    port: 5174,
    strictPort: false,
  },
  build: {
    outDir: "dist",
  },
  optimizeDeps: {
    include: ["react", "react-dom", "zustand"],
  },
});
