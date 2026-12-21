// Build "version B" for scripts/check-stale-chunks.mjs: same app, different chunk file names.
import { mergeConfig } from "vite";
import base from "../vite.config";

export default mergeConfig(base, {
  build: { rolldownOptions: { output: { chunkFileNames: "assets/[name]-[hash]-b.js", entryFileNames: "assets/[name]-[hash]-b.js" } } },
});
