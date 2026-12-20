import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // Installable app. The service worker caches only the app shell;
    // data always comes live from Supabase.
    VitePWA({
      registerType: "autoUpdate",
      // Icons: node scripts/make-icons.mjs (from assets/logo-source.png).
      includeAssets: ["logo.png", "apple-touch-icon.png"],
      manifest: {
        name: "Car-split",
        short_name: "Car-split",
        description: "Who has which family car, and when",
        theme_color: "#2563eb",
        background_color: "#f7f7f7",
        display: "standalone",
        start_url: "/",
        icons: [
          { src: "pwa-192.png", sizes: "192x192", type: "image/png" },
          { src: "pwa-512.png", sizes: "512x512", type: "image/png" },
          { src: "pwa-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      // The service worker also runs in `npm run dev`, so notifications can be tested locally.
      devOptions: { enabled: true },
      workbox: {
        importScripts: ["push-sw.js"],
        navigateFallback: "/index.html",
        globPatterns: ["**/*.{js,css,html,svg,png,woff2}"],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
      },
    }),
  ],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  server: { port: 5173, strictPort: true },
});
