import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    env: { NODE_ENV: "test", DB_STORAGE: ":memory:", JWT_SECRET: "test-secret-test-secret-test-secret" },
    testTimeout: 20000,
  },
});
