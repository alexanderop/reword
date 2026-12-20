import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
export default defineConfig({
  preview: { headers: { "Cache-Control": "no-store" } },
  optimizeDeps: { exclude: ["harper.js"] },
  plugins: [
    VitePWA({
      registerType: "autoUpdate",
      manifest: {
        name: "Reword — English practice",
        short_name: "Reword",
        display: "standalone",
        theme_color: "#101116",
        background_color: "#101116",
        icons: [192, 512].map((size) => ({
          src: "icon-" + size + ".png",
          sizes: size + "x" + size,
          type: "image/png",
        })),
      },
      workbox: {
        maximumFileSizeToCacheInBytes: 30000000,
        globPatterns: ["**/*.{html,js,css,wasm,png,svg}"],
      },
    }),
  ],
});
