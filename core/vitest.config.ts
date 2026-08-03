import { readdirSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

const packagesDir = resolve(import.meta.dirname, "packages");

/** Alias @pelayo2010/<pkg> -> packages/<pkg>/src para tests sobre fuente. */
const alias = Object.fromEntries(
  readdirSync(packagesDir).map((name) => [
    `@pelayo2010/${name}`,
    resolve(packagesDir, name, "src/index.ts"),
  ]),
);

export default defineConfig({
  resolve: { alias },
  test: {
    include: ["packages/*/tests/**/*.test.ts", "tests/**/*.test.ts"],
    environment: "node",
    passWithNoTests: false,
    coverage: {
      provider: "v8",
      reportsDirectory: "coverage",
      include: ["packages/*/src/**/*.ts"],
      reporter: ["text-summary", "json-summary", "lcov", "html"],
      // Umbral real del gate de cobertura (P0-1). No bajar sin changeset.
      thresholds: {
        statements: 85,
        branches: 85,
        functions: 90,
        lines: 85,
      },
    },
  },
});
