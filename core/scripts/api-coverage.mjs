#!/usr/bin/env node
// api-coverage.mjs — P0-2 · Cobertura de la API pública.
//
// Clasifica cada símbolo exportado por los 21 paquetes (fuente: api/public-api.json)
// en tres categorías:
//   - runtime-tested      : valor en runtime referenciado por al menos un test del paquete
//   - runtime-untested    : valor en runtime SIN test  → bloqueante
//   - type-only-justified : type/interface, sin runtime observable → no requiere test
//
// Escribe api/public-api-coverage.json y, en modo --check, falla si existe
// cualquier símbolo runtime sin test que no esté justificado en JUSTIFIED.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const snapshot = JSON.parse(fs.readFileSync(path.join(root, "api/public-api.json"), "utf8"));
const outFile = path.join(root, "api/public-api-coverage.json");
const mode = process.argv.includes("--check") ? "check" : "write";

const RUNTIME_KINDS = new Set(["function", "const", "class", "enum"]);

/** Exports runtime justificados sin test directo (motivo obligatorio). */
const JUSTIFIED = {
  // formato: "paquete::simbolo": "motivo"
};

function testCorpus(pkg) {
  const dir = path.join(root, "packages", pkg, "tests");
  if (!fs.existsSync(dir)) return "";
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".ts"))
    .map((f) => fs.readFileSync(path.join(dir, f), "utf8"))
    .join("\n");
}

const report = { version: 1, generatedAt: null, totals: {}, packages: {} };
const untested = [];

for (const [pkg, exports] of Object.entries(snapshot.packages)) {
  const corpus = testCorpus(pkg);
  const entry = { tested: [], untestedJustified: [], untested: [], typeOnly: [] };
  for (const [symbol, kind] of Object.entries(exports)) {
    if (!RUNTIME_KINDS.has(kind)) {
      entry.typeOnly.push(symbol);
      continue;
    }
    const used = new RegExp(`\\b${symbol}\\b`).test(corpus);
    if (used) entry.tested.push(symbol);
    else if (JUSTIFIED[`${pkg}::${symbol}`]) {
      entry.untestedJustified.push({ symbol, reason: JUSTIFIED[`${pkg}::${symbol}`] });
    } else {
      entry.untested.push(symbol);
      untested.push(`${pkg}::${symbol}`);
    }
  }
  report.packages[pkg] = entry;
}

const sum = (f) => Object.values(report.packages).reduce((n, e) => n + f(e), 0);
report.totals = {
  packages: Object.keys(report.packages).length,
  symbols: sum((e) => e.tested.length + e.typeOnly.length + e.untested.length + e.untestedJustified.length),
  runtimeTested: sum((e) => e.tested.length),
  runtimeUntestedJustified: sum((e) => e.untestedJustified.length),
  runtimeUntested: sum((e) => e.untested.length),
  typeOnly: sum((e) => e.typeOnly.length),
};
const runtimeTotal = report.totals.runtimeTested + report.totals.runtimeUntested + report.totals.runtimeUntestedJustified;
report.totals.runtimeCoveragePct = Number(((report.totals.runtimeTested / runtimeTotal) * 100).toFixed(2));

if (mode === "write") {
  fs.writeFileSync(outFile, JSON.stringify(report, null, 2) + "\n");
  console.log("Inventario escrito en api/public-api-coverage.json");
}
console.log(
  `API pública: ${report.totals.symbols} símbolos · runtime ${runtimeTotal} ` +
    `(con test ${report.totals.runtimeTested}, justificados ${report.totals.runtimeUntestedJustified}, ` +
    `sin test ${report.totals.runtimeUntested}) · sólo-tipos ${report.totals.typeOnly} · ` +
    `cobertura runtime ${report.totals.runtimeCoveragePct}%`,
);

if (untested.length > 0) {
  console.error("\nExports runtime sin test ni justificación:\n");
  for (const s of untested) console.error(`  - ${s}`);
  console.error("\nAñade un test o justifícalo en JUSTIFIED (scripts/api-coverage.mjs).");
  process.exit(1);
}
