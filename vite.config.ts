import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Only run tests in src/. Tests for future lessons wait in learn/ until you start them.
    include: ["src/**/*.test.ts"],
  },
});
