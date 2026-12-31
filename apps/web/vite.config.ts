// Purpose: Vite build/dev configuration for the Northstar Invest web app.
// The dev server proxies /api to the C# backend so the frontend and the
// versioned API share an origin during local development.
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": "http://localhost:5080",
    },
  },
});
