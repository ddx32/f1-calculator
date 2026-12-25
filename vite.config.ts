/// <reference types="vitest/config" />
import react from "@vitejs/plugin-react-swc";
import { defineConfig } from "vite";

// Set API_PROXY to use a local Worker (see README) instead of production.
const apiProxy = process.env.API_PROXY;

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    outDir: "build",
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    coverage: {
      include: ["src/**/*.{ts,tsx}"],
      exclude: [
        "src/index.tsx",
        "src/test/**",
        "src/**/*.test.{ts,tsx}",
        "src/**/*.d.ts",
      ],
    },
  },
  server: {
    proxy: {
      "/api": {
        target: apiProxy ?? "https://f1calculator.com",
        // The local Worker needs the browser's own host for its origin checks.
        changeOrigin: !apiProxy,
      },
    },
  },
});
