// vite.config.js
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    open: true, // auto-open browser on `npm run dev`
    port: 5173, // change if needed
  },
  build: {
    outDir: "dist",
    sourcemap: false,
  },
});
