import { defineConfig } from "vitest/config";

export default defineConfig({
  // Relative paths, so the built site works under any GitHub Pages address (https://name.github.io/repo/).
  base: "./",
  test: {
    // Only run tests in src/. Tests for future lessons wait in learn/ until you start them.
    include: ["src/**/*.test.ts"],
  },
});
