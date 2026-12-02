import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      workbox: {
        // The map engine is large and needs the network anyway, so only map
        // visitors download it.
        globIgnores: ["**/node_modules/**/*", "**/*maplibre*"],
        // Signup requires a live API. Load its matching app shell on navigation.
        navigateFallbackDenylist: [/^\/(?:register(?:-renter|-supplier)?|choose-role|login)\/?(?:\?|$)/],
        runtimeCaching: [{
          urlPattern: ({ request, url }) =>
            request.mode === "navigate" &&
            /^\/(?:register(?:-renter|-supplier)?|choose-role|login)\/?$/.test(url.pathname),
          handler: "NetworkOnly",
          options: { fetchOptions: { cache: "reload" } },
        }],
      },
      includeAssets: ["favicon.ico", "apple-touch-icon.png", "masked-icon.svg"],
      manifest: {
        name: "Rent-A-Way",
        short_name: "RentAWay",
        description: "Find Better Ways to Save with Equipment Rentals",
        theme_color: "#0f1729",
        background_color: "#ffffff",
        display: "standalone",
        start_url: "/",
        scope: "/",
        icons: [
          {
            src: "pwa-192x192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
          },
          {
            src: "pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any maskable",
          },
        ],
      },
    }),
  ],
  server: { port: 5173 },
});
