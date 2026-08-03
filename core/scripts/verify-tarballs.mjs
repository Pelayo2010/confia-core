#!/usr/bin/env node
// Validación de empaquetado y consumo externo (P0-2, gate de publicación):
// 1. Empaqueta los 21 paquetes con `npm pack`.
// 2. Comprueba el contenido del tarball (sin sourcemaps, sin src/, sin basura).
// 3. Instala TODOS los tarballs en un proyecto externo limpio.
// 4. Smoke test ESM real de cada paquete + rechazo de `require()`.
// 5. Typecheck del consumidor con `strict: true` y `skipLibCheck: false`.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const packagesDir = path.join(root, "packages");
const outDir = path.join(root, ".tarballs");
const run = (cmd, args, cwd) => {
  try {
    return execFileSync(cmd, args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  } catch (error) {
    console.error(`\nFALLO: ${cmd} ${args.join(" ")}\n${error.stdout ?? ""}${error.stderr ?? ""}`);
    process.exit(1);
  }
};

const names = fs.readdirSync(packagesDir).sort();
const errors = [];

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

console.log("== 1/6 build");
run("npm", ["run", "build"], root);

console.log("== 2/6 npm pack + auditoría de contenido");
const tarballs = {};
const sizes = {};
for (const dir of names) {
  const pkgDir = path.join(packagesDir, dir);
  const out = JSON.parse(run("npm", ["pack", "--json", "--pack-destination", outDir], pkgDir));
  const meta = out[0];
  tarballs[dir] = path.join(outDir, meta.filename);
  sizes[dir] = { bytes: meta.size, unpacked: meta.unpackedSize, files: meta.entryCount };
  for (const entry of meta.files) {
    if (entry.path.endsWith(".map")) errors.push(`${dir}: el tarball incluye sourcemap ${entry.path}`);
    if (entry.path.startsWith("src/")) errors.push(`${dir}: el tarball incluye fuentes ${entry.path}`);
    if (entry.path.endsWith(".tsbuildinfo")) errors.push(`${dir}: el tarball incluye ${entry.path}`);
    if (entry.path.startsWith("tests/")) errors.push(`${dir}: el tarball incluye tests ${entry.path}`);
  }
  for (const required of ["package.json", "README.md", "CHANGELOG.md", "LICENSE", "NOTICE", "dist/index.js", "dist/index.d.ts"]) {
    if (!meta.files.some((f) => f.path === required)) errors.push(`${dir}: falta ${required} en el tarball`);
  }
}

console.log("== 3/6 instalación externa limpia");
const consumer = fs.mkdtempSync(path.join(os.tmpdir(), "confia-consumer-"));
fs.writeFileSync(
  path.join(consumer, "package.json"),
  JSON.stringify({ name: "confia-consumer", private: true, type: "module", version: "0.0.0" }, null, 2),
);
run("npm", ["install", "--no-audit", "--no-fund", ...names.map((d) => tarballs[d])], consumer);

console.log("== 4/6 smoke tests ESM");
const ident = (dir) => `ns_${dir.replace(/-/g, "_")}`;
const smoke = names.map((dir) => `import * as ${ident(dir)} from "@pelayo2010/${dir}";`).join("\n");
fs.writeFileSync(
  path.join(consumer, "smoke.mjs"),
  `${smoke}
import { createRequire } from "node:module";
const mods = {${names.map((d) => `"${d}": ${ident(d)}`).join(", ")}};
let withRuntime = 0, typeOnly = 0;
for (const [name, mod] of Object.entries(mods)) {
  if (Object.keys(mod).length > 0) withRuntime += 1; else typeOnly += 1;
}
const req = createRequire(import.meta.url);
let cjsRejected = false;
try { req("@pelayo2010/types"); } catch { cjsRejected = true; }
if (!cjsRejected) { console.error("FALLO: require() debería fallar (ESM puro)"); process.exit(1); }
console.log(JSON.stringify({ packages: Object.keys(mods).length, runtime: withRuntime, typeOnly, cjsRejected }));
`,
);
const smokeOut = run("node", ["smoke.mjs"], consumer).trim();
console.log(`   ${smokeOut}`);

console.log("== 5/6 typecheck del consumidor (strict, skipLibCheck:false)");
fs.writeFileSync(
  path.join(consumer, "tsconfig.json"),
  JSON.stringify(
    {
      compilerOptions: {
        target: "ES2022",
        module: "ESNext",
        moduleResolution: "Bundler",
        strict: true,
        exactOptionalPropertyTypes: false,
        skipLibCheck: false,
        noEmit: true,
        types: [],
      },
      files: ["consumer.ts"],
    },
    null,
    2,
  ),
);
fs.writeFileSync(
  path.join(consumer, "consumer.ts"),
  `${names.map((d) => `import type * as ${ident(d)}_types from "@pelayo2010/${d}";`).join("\n")}
import type { Result, CoreError } from "@pelayo2010/types";
import { createEventBus } from "@pelayo2010/event-bus";
import { createPatternSet } from "@pelayo2010/guardrails";
import { buildTrustScore } from "@pelayo2010/hub-trust";

const bus = createEventBus();
const patterns = createPatternSet("consumer", []);
type Check = Result<number, CoreError>;
const value: Check = { ok: true, value: 1 };
export const used = [typeof bus, typeof patterns, typeof buildTrustScore, value.ok] as const;
export type Ports = typeof ns_ports_types;
`,
);
run("node", [require.resolve("typescript/bin/tsc"), "-p", "tsconfig.json"], consumer);

console.log("== 6/6 tree-shaking y tamaño de bundle");
const esbuild = await import("esbuild");
const bundles = {};
const cases = [
  ["hub-trust/todo", `export * from "@pelayo2010/hub-trust";`],
  ["hub-trust/1-simbolo", `export { buildTrustScore } from "@pelayo2010/hub-trust";`],
  ["guardrails/todo", `export * from "@pelayo2010/guardrails";`],
  ["guardrails/1-simbolo", `export { detect } from "@pelayo2010/guardrails";`],
  ["recommendation-engine/todo", `export * from "@pelayo2010/recommendation-engine";`],
  ["recommendation-engine/1-simbolo", `export { createRecommendationEngine } from "@pelayo2010/recommendation-engine";`],
];
for (const [label, source] of cases) {
  const entry = path.join(consumer, `bundle-${label.replace(/[/]/g, "_")}.ts`);
  fs.writeFileSync(entry, source);
  const built = await esbuild.build({
    entryPoints: [entry],
    bundle: true,
    minify: true,
    treeShaking: true,
    format: "esm",
    platform: "neutral",
    write: false,
    absWorkingDir: consumer,
    logLevel: "silent",
  });
  bundles[label] = built.outputFiles[0].contents.byteLength;
  console.log(`   ${label}: ${bundles[label]} B`);
}
for (const pkg of ["hub-trust", "guardrails", "recommendation-engine"]) {
  if (bundles[`${pkg}/1-simbolo`] >= bundles[`${pkg}/todo`]) {
    errors.push(`${pkg}: el tree-shaking no reduce el bundle al importar un único símbolo`);
  }
}

const report = {
  tarballs: sizes,
  bundles,
  totalBytes: Object.values(sizes).reduce((n, s) => n + s.bytes, 0),
  totalUnpacked: Object.values(sizes).reduce((n, s) => n + s.unpacked, 0),
  consumer,
};
fs.writeFileSync(path.join(root, "api", "packaging-report.json"), JSON.stringify(report, null, 2) + "\n");

if (errors.length > 0) {
  console.error(`\nProblemas de empaquetado (${errors.length}):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(
  `\nEmpaquetado OK: ${names.length} tarballs, ${(report.totalBytes / 1024).toFixed(1)} KiB comprimidos, ${(report.totalUnpacked / 1024).toFixed(1)} KiB desempaquetados.`,
);
