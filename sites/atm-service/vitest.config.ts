import { defineConfig } from "vitest/config";

// Pure logic is colocated with the source it belongs to, so tests can import
// it without touching the DOM or any runtime browser state.
export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
  },
});
