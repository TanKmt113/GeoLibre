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
