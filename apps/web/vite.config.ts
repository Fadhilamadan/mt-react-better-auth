import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      // Same-origin in dev so Better Auth's session cookie just works.
      "/api": {
        target: "http://localhost:3000",
        changeOrigin: false,
      },
    },
  },
});
