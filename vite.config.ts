import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  server: {
    host: true,
    allowedHosts: (process.env.__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS ?? "")
      .split(",")
      .filter(Boolean),
    proxy: {
      "/api": "http://127.0.0.1:8788",
    },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icon.svg", "icons/apple-touch-icon.png"],
      manifest: {
        name: "ONCE — Her şampiyon bir kez",
        short_name: "ONCE",
        description:
          "Çark şampiyonu seçer, her şampiyon yalnızca bir kez oynanır. Kazanma oranın telefon ve bilgisayarda ortak.",
        lang: "tr",
        dir: "ltr",
        theme_color: "#05070c",
        background_color: "#05070c",
        display: "standalone",
        start_url: "/",
        scope: "/",
        categories: ["games", "utilities", "sports"],
        icons: [
          { src: "icons/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icons/icon-512.png", sizes: "512x512", type: "image/png" },
          {
            src: "icons/icon-maskable-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,webmanifest,woff2}"],
        globIgnores: ["champions/**"],
        navigateFallback: "/index.html",
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            urlPattern: /\/api\//,
            handler: "NetworkOnly",
          },
          {
            urlPattern: /\/champions\/.*\.png$/,
            handler: "CacheFirst",
            options: {
              cacheName: "champions",
              expiration: { maxEntries: 220, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
        ],
      },
    }),
  ],
  build: {
    target: "es2020",
  },
});
