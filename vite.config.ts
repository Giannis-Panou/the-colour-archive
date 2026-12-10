/// <reference types="vitest/config" />

/*
 * Settings for Vite (runs the app while developing, and builds it) and Vitest (the unit tests).
 * Why: both read this file, so the tests handle the code the same way the real build does.
 */

import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        // Libraries change less often than the app, so separate files stay cached between releases.
        manualChunks: {
          react: ["react", "react-dom", "react-router"],
          supabase: ["@supabase/supabase-js"],
        },
      },
    },
  },
  test: {
    // Unit tests only; the browser tests in e2e/ run with Playwright.
    include: ["src/**/*.test.ts"],
    // A pretend browser page, since much of the code expects localStorage and document.
    environment: "jsdom",
  },
});
